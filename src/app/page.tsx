"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { Player } from "@remotion/player";
import { MyComposition, MyCompositionProps } from "../remotion/Composition";
import { SubtitleItem } from "../remotion/Subtitles";
import { Upload, FileAudio, FileVideo, Image as ImageIcon, Play, Save } from 'lucide-react';

export default function Home() {
  const [mode, setMode] = useState<'video' | 'slideshow'>('slideshow');
  const [audioFile, setAudioFile] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [durationInSeconds, setDurationInSeconds] = useState(10); // Default 10s
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [status, setStatus] = useState<string>("");

  // Handler for file uploads
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'audio' | 'video' | 'image') => {
    if (!e.target.files?.length) return;

    setStatus(`Uploading ${type}...`);
    const formData = new FormData();

    // For images, handle multiple
    if (type === 'image') {
      Array.from(e.target.files).forEach(file => {
        // We need separate requests or a loop because our API handles single file in this simple version,
        // or check if API supports multiple. The current API handles one file 'file'.
        // Let's modify logic to upload one by one for simplicity here or Promise.all
      });

      // Simplified: just take the files and upload parallel
      const uploadPromises = Array.from(e.target.files).map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await res.json();
        return data.filename;
      });

      const uploadedImages = await Promise.all(uploadPromises);
      setImages(prev => [...prev, ...uploadedImages].sort()); // Sort by name
      setStatus(`Uploaded ${uploadedImages.length} images.`);
    } else {
      // Single file (audio or video)
      const file = e.target.files[0];
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (type === 'audio') {
        setAudioFile(data.filename);
        setMode('slideshow');
        // Estimate duration? We need metadata. 
        // For now, let's ask user or use a default.
      } else {
        setVideoFile(data.filename);
        setMode('video');
      }
      setStatus(`Uploaded ${data.filename}`);
    }
  };

  const runTranscription = async () => {
    const targetFile = mode === 'video' ? videoFile : audioFile;
    if (!targetFile) {
      alert("No audio/video file to transcribe!");
      return;
    }

    setIsTranscribing(true);
    setStatus("Transcribing... (this may take a while)");

    try {
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: JSON.stringify({ filename: targetFile }),
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();

      if (data.subtitles) {
        setSubtitles(data.subtitles);
        setStatus("Transcription complete!");

        // Helper to set duration based on last subtitle?
        const lastSub = data.subtitles[data.subtitles.length - 1];
        if (lastSub) {
          // Frame to seconds
          setDurationInSeconds(Math.ceil(lastSub.endFrame / 30) + 2);
        }
      } else {
        setStatus("Transcription failed: " + data.error);
      }
    } catch (e) {
      console.error(e);
      setStatus("Error during transcription");
    } finally {
      setIsTranscribing(false);
    }
  };

  const inputProps: MyCompositionProps = {
    mode,
    audioFileName: audioFile,
    videoFileName: videoFile,
    images: images,
    subtitles: subtitles
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Sidebar / Controls */}
      <div className="w-1/3 p-4 border-r border-gray-700 overflow-y-auto">
        <h1 className="text-2xl font-bold mb-6">Video Generator</h1>

        <div className="mb-6 space-y-4">
          <div className="p-4 bg-gray-800 rounded-lg">
            <label className="block mb-2 font-bold flex items-center gap-2">
              <FileAudio size={20} /> Audio / Video Source
            </label>
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file?.type.startsWith('video')) handleUpload(e, 'video');
                else handleUpload(e, 'audio');
              }}
              className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
            />
            <div className="text-xs text-gray-400 mt-1">
              Current: {mode === 'video' ? videoFile : audioFile || 'None'}
            </div>
          </div>

          {mode === 'slideshow' && (
            <div className="p-4 bg-gray-800 rounded-lg">
              <label className="block mb-2 font-bold flex items-center gap-2">
                <ImageIcon size={20} /> Images
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleUpload(e, 'image')}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-600 file:text-white hover:file:bg-green-700"
              />
              <div className="text-xs text-gray-400 mt-1">
                Count: {images.length}
              </div>
            </div>
          )}
        </div>

        <div className="mb-6">
          <button
            onClick={runTranscription}
            disabled={isTranscribing || (!audioFile && !videoFile)}
            className={`w-full py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 ${isTranscribing ? 'bg-gray-600' : 'bg-purple-600 hover:bg-purple-700'}`}
          >
            {isTranscribing ? 'Transcribing...' : 'Run Whisper Transcription'}
          </button>
          {status && <p className="text-sm text-yellow-400 mt-2 text-center">{status}</p>}
        </div>

        {/* Subtitle Editor */}
        <div className="bg-gray-800 rounded-lg p-2">
          <h3 className="font-bold mb-2 p-2">Subtitles ({subtitles.length})</h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {subtitles.map((sub, idx) => (
              <div key={idx} className="p-2 bg-gray-700 rounded text-sm">
                <div className="flex gap-2 mb-1">
                  <input
                    type="number"
                    value={sub.startFrame}
                    onChange={(e) => {
                      const newSubs = [...subtitles];
                      newSubs[idx].startFrame = parseInt(e.target.value);
                      setSubtitles(newSubs);
                    }}
                    className="w-16 bg-gray-900 border border-gray-600 rounded px-1"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    value={sub.endFrame}
                    onChange={(e) => {
                      const newSubs = [...subtitles];
                      newSubs[idx].endFrame = parseInt(e.target.value);
                      setSubtitles(newSubs);
                    }}
                    className="w-16 bg-gray-900 border border-gray-600 rounded px-1"
                  />
                </div>
                <textarea
                  value={sub.text}
                  onChange={(e) => {
                    const newSubs = [...subtitles];
                    newSubs[idx].text = e.target.value;
                    setSubtitles(newSubs);
                  }}
                  className="w-full bg-gray-900 border border-gray-600 rounded p-1"
                  rows={2}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="w-2/3 p-8 flex flex-col items-center justify-center bg-black">
        <div className="w-full max-w-4xl aspect-video border border-gray-700 shadow-2xl">
          <Player
            component={MyComposition}
            inputProps={inputProps}
            durationInFrames={Math.ceil(durationInSeconds * 30)}
            fps={30}
            compositionWidth={1920}
            compositionHeight={1080}
            style={{
              width: '100%',
              height: '100%',
            }}
            controls
          />
        </div>
      </div>
    </div>
  );
}
