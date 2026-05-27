import React, { useState, useEffect, useRef } from 'react';
import { Upload, QrCode, Download, Copy, Check } from 'lucide-react';

interface ImageMeta {
  id: string;
  name: string;
  type: 'asset' | 'upload';
  size_bytes: number;
}

interface ServerStatus {
  status: string;
  local_ip: string;
  frontend_port: number;
  backend_port: number;
}

export default function Dashboard() {
  const getApiBase = () => {
    if (window.location.port && window.location.port !== '8000') {
      const hostname = window.location.hostname || 'localhost';
      return `http://${hostname}:8000`;
    }
    return window.location.origin;
  };
  
  const API_BASE = getApiBase();
  
  const [images, setImages] = useState<ImageMeta[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImageMeta | null>(null);
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  
  // Customization
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  
  // States
  const [isUploading, setIsUploading] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrCodeBlob, setQrCodeBlob] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch status and images on load
  useEffect(() => {
    fetchStatus();
    fetchImages();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/status`);
      if (res.ok) {
        const data = await res.json();
        setServerStatus(data);
      }
    } catch (err) {
      console.error("Failed to fetch server status", err);
    }
  };

  const fetchImages = async (selectNewId?: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/images`);
      if (res.ok) {
        const data = await res.json();
        setImages(data.images);
        
        if (data.images.length > 0) {
          if (selectNewId) {
            const found = data.images.find((img: ImageMeta) => img.id === selectNewId);
            if (found) setSelectedImage(found);
          } else if (!selectedImage) {
            setSelectedImage(data.images[0]); // Select first by default
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch images", err);
    }
  };

  // Upload handler
  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_BASE}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        await fetchImages(data.id);
      } else {
        const errorData = await res.json();
        alert(errorData.detail || 'Upload failed');
      }
    } catch (err) {
      console.error('Error uploading file', err);
      alert('Network error uploading file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  // Generate QR Code
  const handleGenerateQR = async () => {
    if (!selectedImage) return;
    setIsGenerating(true);

    // Build scanning URL
    let host = window.location.host;
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      if (serverStatus) {
        const port = window.location.port && window.location.port !== '8000' ? window.location.port : serverStatus.backend_port;
        host = `${serverStatus.local_ip}:${port}`;
      }
    }
    const protocol = window.location.protocol;
    const scanUrl = `${protocol}//${host}/view/${selectedImage.id}`;
    setQrUrl(scanUrl);

    try {
      const res = await fetch(`${API_BASE}/api/qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: scanUrl,
          fg_color: fgColor,
          bg_color: bgColor,
        }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const imageUrl = URL.createObjectURL(blob);
        setQrCodeBlob(imageUrl);
      } else {
        alert('Failed to generate QR Code');
      }
    } catch (err) {
      console.error('Error generating QR', err);
      alert('Network error generating QR Code');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = () => {
    if (!qrUrl) return;
    navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to trigger file input click
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="dashboard-grid">
      {/* Left Column: Creator Panel */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>1. Select or Upload Image</h2>
        
        {/* Drag & Drop File Upload */}
        <div 
          className={`dropzone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
          style={{ marginBottom: '1.5rem' }}
        >
          <input 
            ref={fileInputRef}
            type="file" 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
            accept="image/*"
          />
          {isUploading ? (
            <div className="loader-wrapper" style={{ minHeight: 'auto', padding: '1rem' }}>
              <div className="spinner" style={{ width: '2rem', height: '2rem' }}></div>
              <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.9rem' }}>Uploading your image...</p>
            </div>
          ) : (
            <>
              <Upload className="dropzone-icon" />
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                  Drag and drop your image here
                </p>
                <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>
                  Supports PNG, JPG, JPEG, WEBP or GIF
                </p>
              </div>
            </>
          )}
        </div>

        {/* Gallery Selection */}
        <div className="form-group">
          <label className="form-label">Available Images</label>
          {images.length === 0 ? (
            <div style={{ padding: '1rem', color: 'hsl(var(--text-muted))', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)' }}>
              No images available yet. Upload one!
            </div>
          ) : (
            <div className="asset-gallery">
              {images.map((img) => (
                <div 
                  key={img.id}
                  className={`asset-thumb ${selectedImage?.id === img.id ? 'selected' : ''}`}
                  onClick={() => setSelectedImage(img)}
                  title={img.name}
                >
                  <img 
                    src={`${API_BASE}/api/images/${img.id}/raw`} 
                    alt={img.name} 
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid hsl(var(--border-light))', margin: '2rem 0' }} />

        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>2. Customize QR Code</h2>
        
        {/* Colors */}
        <div className="form-group">
          <label className="form-label font-sans">Colors</label>
          <div className="color-pickers">
            <div>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '0.25rem' }}>Foreground Color</span>
              <div className="color-input-wrapper">
                <input 
                  type="color" 
                  value={fgColor} 
                  onChange={(e) => setFgColor(e.target.value)} 
                />
                <span className="color-value">{fgColor}</span>
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '0.25rem' }}>Background Color</span>
              <div className="color-input-wrapper">
                <input 
                  type="color" 
                  value={bgColor} 
                  onChange={(e) => setBgColor(e.target.value)} 
                />
                <span className="color-value">{bgColor}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Generate Trigger */}
        <button 
          className="btn btn-primary" 
          onClick={handleGenerateQR}
          disabled={!selectedImage || isGenerating}
          style={{ width: '100%', marginTop: '1rem', height: '3.2rem' }}
        >
          {isGenerating ? (
            <div className="spinner" style={{ width: '1.2rem', height: '1.2rem', borderWidth: '2px', borderTopColor: 'white' }}></div>
          ) : (
            <>
              <QrCode size={18} />
              Generate QR Code
            </>
          )}
        </button>
      </div>

      {/* Right Column: Preview Panel */}
      <div className="glass-panel" style={{ borderStyle: 'none' }}>
        <div className="qr-preview-container">
          {qrCodeBlob ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
              <div className="ip-badge">
                <div className="badge-dot"></div>
                {serverStatus ? `Local Network Active: ${serverStatus.local_ip}` : 'Active'}
              </div>
              
              <div className="qr-box">
                <img src={qrCodeBlob} alt="Generated QR Code" className="qr-image" />
              </div>
              
              <p style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '0.5rem' }}>QR Code Generated!</p>
              <p className="scan-instruction">
                Scan this QR code with your phone camera to view the selected image instantly.
              </p>
              
              <div style={{ width: '100%', marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <a 
                  href={qrCodeBlob} 
                  download={`qr-code-${selectedImage?.name || 'image'}.png`}
                  className="btn btn-accent"
                  style={{ textDecoration: 'none' }}
                >
                  <Download size={18} />
                  Download QR Code
                </a>
                
                <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                  <input 
                    type="text" 
                    readOnly 
                    value={qrUrl || ''} 
                    style={{ 
                      flex: 1, 
                      background: 'rgba(255,255,255,0.03)', 
                      border: '1px solid hsl(var(--border-light))', 
                      borderRadius: 'var(--radius-sm)', 
                      padding: '0 1rem', 
                      color: 'hsl(var(--text-secondary))',
                      fontSize: '0.85rem',
                      fontFamily: 'monospace'
                    }}
                  />
                  <button className="btn btn-secondary" onClick={handleCopyLink} title="Copy Link">
                    {copied ? <Check size={16} style={{ color: 'hsl(var(--accent))' }} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '4rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', opacity: 0.8 }}>
              <div style={{ 
                width: '5rem', 
                height: '5rem', 
                borderRadius: '50%', 
                background: 'hsl(var(--primary) / 0.1)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: 'hsl(var(--primary))',
                boxShadow: 'inset 0 0 15px hsl(var(--primary) / 0.2)'
              }}>
                <QrCode size={40} />
              </div>
              <div>
                <p style={{ fontWeight: 700, fontSize: '1.15rem', marginBottom: '0.5rem' }}>Ready to Generate</p>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', maxWidth: '300px' }}>
                  Select an image, configure your desired colors, and click "Generate QR Code" to see the output here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
