import socket
import qrcode
from io import BytesIO

def get_local_ip():
    """
    Dynamically discover the local network IP address.
    This is used to construct a scanning URL that devices on the same Wi-Fi can resolve.
    """
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # Connect to a public address (doesn't actually send data) to determine interface IP
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip

def generate_qr_code(data: str, fg_color: str = "#000000", bg_color: str = "#ffffff") -> bytes:
    """
    Generates a QR code image as bytes with custom foreground and background colors.
    """
    # Create the QR Code object
    qr = qrcode.QRCode(
        version=None,  # Automatically size
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)

    # Render QR code image
    # Note: Pillow/qrcode accepts standard hex colors like "#123456" or color names
    img = qr.make_image(fill_color=fg_color, back_color=bg_color)

    # Save to memory buffer
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
