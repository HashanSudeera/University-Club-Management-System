import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { UploadCloud, Link2, X, Trash2, Move, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = 'http://localhost:4000';

const DEFAULT_FOLDER_BY_VARIANT = {
  logo: 'club-logo',
  banner: 'club-banner',
  post: 'club-post',
  poster: 'event-poster',
};

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const parseInitialPosition = (src = '') => {
  const match = String(src).match(/#pos=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  if (!match) return { x: 50, y: 50 };
  return {
    x: clamp(Number(match[1]), 0, 100),
    y: clamp(Number(match[2]), 0, 100),
  };
};

const stripPositionHash = (src = '') => String(src).replace(/#pos=\d+(?:\.\d+)?,\d+(?:\.\d+)?$/, '');

const renderFullPosterDataUrl = (dataUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (!longest || longest <= maxDim) {
        return resolve(dataUrl);
      }

      const ratio = maxDim / longest;
      const targetW = Math.round(img.naturalWidth * ratio);
      const targetH = Math.round(img.naturalHeight * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);

      ctx.drawImage(img, 0, 0, targetW, targetH);
      const mimeType = dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
      resolve(canvas.toDataURL(mimeType, 0.92));
    };
    img.onerror = () => reject(new Error('Failed to process poster resolution'));
    img.src = dataUrl;
  });

const renderPositionedDataUrl = (dataUrl, position, variant) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const targetSizes = {
        banner: { width: 1200, height: 390 },
        logo: { width: 512, height: 512 },
        post: { width: 1080, height: Math.round(1080 * (img.naturalHeight / img.naturalWidth)) },
      };

      const { width: targetW, height: targetH } =
        variant === 'post' && position.x === 50 && position.y === 50
          ? { width: img.naturalWidth, height: img.naturalHeight }
          : variant === 'post'
          ? { width: 1080, height: 675 }
          : targetSizes[variant] || targetSizes.banner;

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);

      const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (targetW - drawW) * (position.x / 100);
      const offsetY = (targetH - drawH) * (position.y / 100);

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      const mimeType = dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
      resolve(canvas.toDataURL(mimeType, 0.92));
    };
    img.onerror = () => reject(new Error('Failed to process image position'));
    img.src = dataUrl;
  });

function ImageUploadModalContent({
  onClose,
  title,
  uploadUrl,
  method,
  fieldName,
  showCaption,
  initialCaption,
  initialImage,
  previewVariant,
  folder,
  onSelectImage,
  onSuccess,
}) {
  const { auth } = useAuth();
  const hasUrlInitial = Boolean(initialImage && !initialImage.startsWith('data:'));
  const hasDataInitial = Boolean(initialImage && initialImage.startsWith('data:'));

  const [activeTab, setActiveTab] = useState(hasUrlInitial ? 'url' : 'device');
  const [file, setFile] = useState(null);
  const [fileDataUrl, setFileDataUrl] = useState(hasDataInitial ? initialImage : '');
  const [imageUrl, setImageUrl] = useState(hasUrlInitial ? stripPositionHash(initialImage) : '');
  const [urlPreviewError, setUrlPreviewError] = useState(false);
  const [position, setPosition] = useState(() => parseInitialPosition(initialImage));
  const [isDraggingImg, setIsDraggingImg] = useState(false);
  const [imageDimensions, setImageDimensions] = useState(null);
  const [caption, setCaption] = useState(initialCaption || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const dragStartRef = useRef(null);
  const previewBoxRef = useRef(null);

  const onDrop = useCallback((acceptedFiles, fileRejections) => {
    if (fileRejections && fileRejections.length > 0) {
      const firstErr = fileRejections[0].errors?.[0];
      setError(firstErr?.message || 'Invalid image file. Use PNG, JPG, or WEBP up to 5MB.');
      return;
    }

    const selected = acceptedFiles[0];
    if (!selected) return;

    const reader = new FileReader();
    reader.onload = () => {
      setFile(selected);
      setFileDataUrl(String(reader.result || ''));
      setPosition({ x: 50, y: 50 });
      setError('');
    };
    reader.onerror = () => {
      setError('Failed to read selected image file.');
    };
    reader.readAsDataURL(selected);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open: openFilePicker } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: position.x,
      startY: position.y,
    };
    setIsDraggingImg(true);
  };

  const handlePointerMove = (e) => {
    if (!dragStartRef.current || !previewBoxRef.current) return;
    const rect = previewBoxRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;

    // Pulling down/right shifts focal point toward 0% (top/left) so movement matches cursor
    const nextX = clamp(dragStartRef.current.startX - (dx / rect.width) * 100, 0, 100);
    const nextY = clamp(dragStartRef.current.startY - (dy / rect.height) * 100, 0, 100);
    setPosition({ x: Math.round(nextX), y: Math.round(nextY) });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDraggingImg(false);
  };

  const getFinalImageValue = async () => {
    if (previewVariant === 'poster') {
      if (activeTab === 'device') {
        return renderFullPosterDataUrl(fileDataUrl);
      }
      return stripPositionHash(imageUrl.trim());
    }

    if (activeTab === 'device') {
      const shouldCrop =
        previewVariant === 'banner' ||
        previewVariant === 'logo' ||
        position.x !== 50 ||
        position.y !== 50;
      if (!shouldCrop) return fileDataUrl;
      return renderPositionedDataUrl(fileDataUrl, position, previewVariant);
    }

    const cleanUrl = stripPositionHash(imageUrl.trim());
    if (position.x === 50 && position.y === 50) return cleanUrl;
    return `${cleanUrl}#pos=${Math.round(position.x)},${Math.round(position.y)}`;
  };

  const handleConfirm = async () => {
    if (activeTab === 'device' && !fileDataUrl) {
      setError('Please drag & drop or select an image from your device.');
      return;
    }

    if (activeTab === 'url') {
      const trimmed = imageUrl.trim();
      if (!trimmed) {
        setError('Please enter an image URL.');
        return;
      }
      if (!/^https?:\/\/.+/i.test(trimmed) && !trimmed.startsWith('/')) {
        setError('Please enter a valid http:// or https:// image URL.');
        return;
      }
    }

    try {
      setUploading(true);
      setError('');
      let finalValue = await getFinalImageValue();
      const token = auth?.accessToken || localStorage.getItem('token');
      const resolvedFolder =
        folder || DEFAULT_FOLDER_BY_VARIANT[previewVariant] || 'club-post';

      // Upload local device images directly to Cloudinary in the mapped ClubLink subfolder
      if (activeTab === 'device' && finalValue && finalValue.startsWith('data:image/')) {
        const cloudRes = await axios.post(
          `${API_BASE_URL}/api/upload`,
          {
            image: finalValue,
            folder: resolvedFolder,
          },
          {
            headers: {
              ...(token && { Authorization: `Bearer ${token}` }),
            },
          }
        );
        if (!cloudRes?.data?.url) {
          throw new Error('Cloudinary did not return an image URL.');
        }
        finalValue = cloudRes.data.url;
      }

      // Picker mode: return selected image string to caller
      if (onSelectImage) {
        onSelectImage(finalValue);
        onClose();
        return;
      }

      // Direct upload mode (when uploadUrl is provided)
      const res = await axios({
        method,
        url: uploadUrl,
        data: {
          [fieldName]: finalValue,
          ...(showCaption && { description: caption.trim() }),
        },
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      if (onSuccess) onSuccess(res.data);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Upload failed. Please try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const frameClass =
    previewVariant === 'logo'
      ? 'w-44 h-44 rounded-full mx-auto'
      : previewVariant === 'banner'
      ? 'w-full h-40 rounded-xl'
      : 'w-full h-52 rounded-xl';

  const canSubmit =
    !uploading && (activeTab === 'device' ? Boolean(fileDataUrl) : Boolean(imageUrl.trim()));

  const renderDraggablePreview = (src, altText) => {
    if (previewVariant === 'poster') {
      return (
        <div className="space-y-2">
          <div className="relative w-full max-h-80 rounded-xl border border-gray-200 bg-[#0b1b32]/5 flex items-center justify-center p-2 overflow-hidden">
            <img
              src={src}
              alt={altText}
              onLoad={(e) => {
                setImageDimensions({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                });
              }}
              onError={() => {
                if (activeTab === 'url') setUrlPreviewError(true);
              }}
              className="max-h-72 w-auto max-w-full object-contain rounded-lg shadow-xs"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span>Full poster ratio preserved (no crop)</span>
            {imageDimensions && (
              <span className="font-semibold text-[#0b1b32]">
                {imageDimensions.width} × {imageDimensions.height} px
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <div
          ref={previewBoxRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative overflow-hidden border border-gray-200 bg-slate-100 select-none touch-none ${frameClass} ${
            isDraggingImg ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <img
            src={src}
            alt={altText}
            draggable={false}
            style={{ objectPosition: `${position.x}% ${position.y}%` }}
            onError={() => {
              if (activeTab === 'url') setUrlPreviewError(true);
            }}
            className="w-full h-full object-cover pointer-events-none"
          />
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 pointer-events-none whitespace-nowrap">
            <Move className="w-3 h-3" />
            Drag to reposition
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-gray-500">
          <span>
            Position: {position.x}% × {position.y}%
          </span>
          {(position.x !== 50 || position.y !== 50) && (
            <button
              type="button"
              onClick={() => setPosition({ x: 50, y: 50 })}
              className="inline-flex items-center gap-1 font-semibold text-[#0b1b32] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset position
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-upload-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 id="image-upload-modal-title" className="text-lg font-bold text-[#0b1b32]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-gray-400 hover:text-gray-600 cursor-pointer p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs: Upload from Device vs Image URL */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#f1f4f9] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab('device');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'device'
                ? 'bg-white text-[#0b1b32] shadow-xs'
                : 'text-gray-500 hover:text-[#0b1b32]'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Upload from Device
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('url');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'url'
                ? 'bg-white text-[#0b1b32] shadow-xs'
                : 'text-gray-500 hover:text-[#0b1b32]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Image URL
          </button>
        </div>

        {/* Tab 1: Drag & Drop Device Upload */}
        {activeTab === 'device' ? (
          <div className="space-y-2.5">
            {fileDataUrl ? (
              <>
                {renderDraggablePreview(fileDataUrl, 'Selected preview')}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b1b32] hover:underline cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    {file?.name ? `Replace (${file.name})` : 'Choose another file'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setFileDataUrl('');
                      setPosition({ x: 50, y: 50 });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <input {...getInputProps()} />
              </>
            ) : (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 bg-[#fafbfd] hover:border-gray-400'
                }`}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center space-y-1.5 py-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#0b1b32]">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#0b1b32]">
                    {isDragActive
                      ? 'Drop the image here...'
                      : 'Drag & drop an image, or click to browse'}
                  </p>
                  <p className="text-xs text-gray-400">PNG, JPG, WEBP up to 5MB</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Tab 2: Image URL */
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Paste Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setUrlPreviewError(false);
                  setPosition({ x: 50, y: 50 });
                  setError('');
                }}
                placeholder="https://example.com/posts/robotics-workshop.jpg"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-[#0b1b32] placeholder-gray-400 focus:outline-none focus:border-[#0b1b32]"
              />
            </div>

            {imageUrl.trim() && !urlPreviewError ? (
              renderDraggablePreview(stripPositionHash(imageUrl.trim()), 'URL preview')
            ) : (
              <div className="h-32 rounded-xl border border-dashed border-gray-200 bg-[#fafbfd] flex items-center justify-center text-xs text-gray-400">
                {urlPreviewError
                  ? 'Could not load preview from this URL'
                  : 'Image preview will appear here'}
              </div>
            )}
          </div>
        )}

        {/* Optional Caption for direct upload mode */}
        {showCaption && (
          <textarea
            rows="2"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption for this post..."
            className="w-full border border-gray-200 rounded-xl p-3 text-xs text-gray-700 placeholder-gray-400 resize-none focus:outline-none focus:border-[#0b1b32]"
          />
        )}

        {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

        {/* Footer */}
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canSubmit}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {uploading ? 'Uploading...' : onSelectImage ? 'Attach Image' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ImageUploadModal({
  isOpen,
  onClose,
  title = 'Add Image',
  uploadUrl,
  method = 'post',
  fieldName = 'image',
  showCaption = false,
  initialCaption = '',
  initialImage = '',
  previewVariant = 'post',
  folder,
  onSelectImage,
  onSuccess,
}) {
  if (!isOpen) return null;

  return (
    <ImageUploadModalContent
      key={`${previewVariant}-${folder || ''}-${initialImage}-${initialCaption}`}
      onClose={onClose}
      title={title}
      uploadUrl={uploadUrl}
      method={method}
      fieldName={fieldName}
      showCaption={showCaption}
      initialCaption={initialCaption}
      initialImage={initialImage}
      previewVariant={previewVariant}
      folder={folder}
      onSelectImage={onSelectImage}
      onSuccess={onSuccess}
    />
  );
}

export default ImageUploadModal;
