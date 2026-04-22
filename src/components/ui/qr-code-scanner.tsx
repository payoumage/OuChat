import React, { useRef, useEffect, useState, useCallback } from 'react';
import { X, Camera, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface QRCodeScannerProps {
  onScan: (result: { text: string; type: 'contact' | 'payment' | 'transfer' | 'group' }) => void;
  onClose: () => void;
  title?: string;
}

export default function QRCodeScanner({ onScan, onClose, title = 'Scan QR Code' }: QRCodeScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const [scanner, setScanner] = useState<Html5QrcodeScanner | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  const startScanner = useCallback(async () => {
    if (!scannerRef.current) return;

    const html5QrCode = new Html5QrcodeScanner(
      'scanner',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      },
      false
    );

    setScanner(html5QrCode);

    html5QrCode.render(
      async (decodedText: string) => {
        setIsScanning(false);
        setScanResult(decodedText);
        // Parse QR data (multi-use)
        try {
          const data = JSON.parse(decodedText);
          const type = data.type as 'contact' | 'payment' | 'transfer' | 'group';
          onScan({ text: decodedText, type });
        } catch {
          // Fallback vCard or plain text
          if (decodedText.includes('BEGIN:VCARD')) {
            onScan({ text: decodedText, type: 'contact' });
          } else {
            toast.error('Invalid QR format');
          }
        }
      },
      (error) => {
        // Silent fail on no QR
      }
    );

    setIsScanning(true);
  }, [onScan]);

  const stopScanner = useCallback(() => {
    if (scanner) {
      scanner.clear();
      setScanner(null);
    }
    setIsScanning(false);
  }, [scanner]);

  useEffect(() => {
    startScanner();

    return () => {
      stopScanner();
    };
  }, [startScanner, stopScanner]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4">
      <div className="glass rounded-3xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 pb-4 border-b border-border/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">{title}</h3>
            <p className="text-sm text-muted-foreground">Position QR code in frame</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-all"
            aria-label="Close scanner"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scanner View */}
        <div className="flex-1 relative overflow-hidden bg-black">
          <div ref={scannerRef} id="scanner" className="w-full h-full" />
          {!isScanning && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="text-center text-white">
                <Camera size={48} className="mx-auto mb-4 opacity-50" />
                <p className="text-lg font-semibold mb-2">Starting camera...</p>
                <p className="text-sm opacity-75">Allow camera access</p>
              </div>
            </div>
          )}
          {/* Scan overlay */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-black/20" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] border-4 border-green-500/80 rounded-2xl flex items-center justify-center">
              <div className="w-full h-full bg-black/20 rounded-xl animate-pulse" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 pt-2 space-y-2">
          <button
            onClick={stopScanner}
            disabled={!isScanning}
            className="w-full py-3 rounded-2xl bg-secondary border border-border/50 text-foreground hover:bg-secondary/70 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
          >
            <Camera size={16} />
            {!isScanning ? 'Camera Off' : 'Stop Scanner'}
          </button>
          {scanResult && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-2xl text-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-green-400">✓ Scanned!</span>
                <Check size={16} className="text-green-400" />
              </div>
              <code className="text-xs bg-green-500/20 px-2 py-1 rounded text-green-300 break-all">
                {scanResult.slice(0, 50)}...
              </code>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

