"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { validBarcode } from "@/lib/domain";

export function CameraView({ mode, onCode, onPhoto, close }: {
  mode: "camera" | "barcode";
  onCode: (code: string) => void;
  onPhoto: (file: File) => void;
  close: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { onCodeRef.current = onCode; }, [onCode]);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    let controls: { stop: () => void } | undefined;
    const preview = video.current;
    async function open() {
      try {
        if (!preview || !navigator.mediaDevices?.getUserMedia) throw new Error("Camera unavailable");
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        if (mode === "barcode") {
          const { BrowserMultiFormatOneDReader } = await import("@zxing/browser");
          if (cancelled) return;
          controls = await new BrowserMultiFormatOneDReader().decodeFromStream(stream, preview, (result, _error, scanner) => {
            const value = result?.getText();
            if (!cancelled && value && validBarcode(value)) {
              scanner.stop();
              onCodeRef.current(value);
            }
          });
          if (cancelled) controls.stop();
        } else {
          preview.srcObject = stream;
          await preview.play();
        }
        if (!cancelled) setReady(true);
      } catch {
        stream?.getTracks().forEach((track) => track.stop());
        if (!cancelled) setError("Camera unavailable. Check permission or use a file or manual barcode.");
      }
    }
    void open();
    return () => {
      cancelled = true;
      controls?.stop();
      stream?.getTracks().forEach((track) => track.stop());
      if (preview) preview.srcObject = null;
    };
  }, [mode]);

  function capture() {
    const current = video.current;
    if (!current?.videoWidth) return;
    const ratio = Math.min(1, 1600 / Math.max(current.videoWidth, current.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(current.videoWidth * ratio);
    canvas.height = Math.round(current.videoHeight * ratio);
    canvas.getContext("2d")?.drawImage(current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => { if (blob) onPhoto(new File([blob], "camera.jpg", { type: "image/jpeg" })); }, "image/jpeg", .88);
  }

  return <div className="camera-view">
    <video ref={video} muted playsInline aria-label={mode === "barcode" ? "Barcode camera" : "Camera preview"} />
    {!error && mode === "barcode" && <div className="camera-guide" aria-hidden="true" />}
    <button type="button" className="camera-close" onClick={close} aria-label="Close camera"><X size={19} /></button>
    {error ? <p role="alert" className="camera-message">{error}</p> : !ready ? <p className="camera-message">Opening camera…</p> :
      mode === "camera" && <button type="button" className="camera-capture" onClick={capture}><Camera size={17} /> Take photo</button>}
  </div>;
}
