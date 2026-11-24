import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';

function ImageUploadModal({
  isOpen,
  onClose,
  title,
  uploadUrl,
  method = 'post',
  fieldName = 'image',
  showCaption = false,
  initialCaption = '',
  onSuccess,
}) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState(initialCaption);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const onDrop = useCallback((acceptedFiles) => {
    const selected = acceptedFiles[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setError('');
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  if (!isOpen) return null;

  const handleUpload = async () => {
    if (!file) return setError('Please select an image first.');

    const formData = new FormData();
    formData.append(fieldName, file);
    if (showCaption) {
      formData.append('content', caption.trim());
    }

    try {
      setUploading(true);
      setError('');
      const token = localStorage.getItem('token');

      const res = await axios({
        method,
        url: uploadUrl,
        data: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      onSuccess(res.data);
      handleClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreview('');
    setCaption('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0b1b32]">{title}</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 cursor-pointer text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Drag & Drop Area */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 bg-[#fafbfd] hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} />
          {preview ? (
            <img src={preview} alt="Preview" className="w-full h-44 object-cover rounded-lg" />
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0b1b32]">
                {isDragActive ? 'Drop the image here...' : 'Drag & drop an image, or click to browse'}
              </p>
              <p className="text-xs text-gray-400">PNG, JPG, WEBP up to 5MB</p>
            </div>
          )}
        </div>

        {/* Optional Caption for Club Posts */}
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

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={uploading || !file}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0b1b32] hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImageUploadModal;