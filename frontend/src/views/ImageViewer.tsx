
interface ImageViewerProps {
  imageId: string;
}

export default function ImageViewer({ imageId }: ImageViewerProps) {
  const getApiBase = () => {
    if (window.location.port && window.location.port !== '8000') {
      const hostname = window.location.hostname || 'localhost';
      return `http://${hostname}:8000`;
    }
    return window.location.origin;
  };
  
  const API_BASE = getApiBase();
  const imageUrl = `${API_BASE}/api/images/${imageId}/raw`;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100vw',
      padding: '1.5rem',
      boxSizing: 'border-box',
      textAlign: 'center',
      animation: 'fadeIn 0.8s ease-out',
      position: 'relative',
      zIndex: 10
    }}>
      {/* Decorative Floating Hearts/Celebration Element */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: -1,
        overflow: 'hidden'
      }}>
        {/* Simple CSS-based ambient glows */}
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '10%',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(255, 51, 102, 0.15) 0%, transparent 70%)',
          borderRadius: '50%'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '20%',
          right: '10%',
          width: '350px',
          height: '350px',
          background: 'radial-gradient(circle, rgba(255, 153, 51, 0.1) 0%, transparent 70%)',
          borderRadius: '50%'
        }} />
      </div>

      {/* Premium Heading */}
      <h1 style={{
        fontSize: '2.8rem',
        fontWeight: 800,
        marginBottom: '1.8rem',
        background: 'linear-gradient(135deg, #FF3366 10%, #FF9933 90%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        filter: 'drop-shadow(0 4px 12px rgba(255, 51, 102, 0.25))',
        animation: 'slideDown 0.6s ease-out',
        lineHeight: 1.2
      }}>
        HAPPY MARRIED LIFE BRO! 🎉
      </h1>
      
      {/* Image container */}
      <div style={{
        maxWidth: '100%',
        width: 'fit-content',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '24px',
        padding: '12px',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)'
      }}>
        <img 
          src={imageUrl} 
          alt="Wedding Wish" 
          style={{
            maxWidth: '100%',
            maxHeight: '68vh',
            borderRadius: '16px',
            objectFit: 'contain',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
          }}
        />
      </div>
    </div>
  );
}
