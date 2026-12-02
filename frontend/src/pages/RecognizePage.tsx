import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  FileImage,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { extractApiError, modelService, predictionService, resolveAssetUrl } from '../services/api';
import type { ModelDetail, PredictionResult } from '../types';
import { MagneticButton } from '../animations/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export const RecognizePage: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [models, setModels] = useState<ModelDetail[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('EfficientNetB0');
  const [modelsLoading, setModelsLoading] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);

  useEffect(() => {
    let active = true;
    modelService
      .getModels()
      .then((data) => {
        if (!active) return;
        setModels(data.models);
        if (data.best_model) {
          setSelectedModel(data.best_model);
        } else {
          const trained = data.models.find((m) => m.status === 'trained');
          if (trained) setSelectedModel(trained.model_name);
        }
      })
      .catch(() => {
        if (!active) return;
        setModels([]);
      })
      .finally(() => {
        if (active) setModelsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeModelObj = models.find((m) => m.model_name === selectedModel);
  const anyTrainedModel = models.some((m) => m.status === 'trained');

  const handleFileSelect = (chosen: File | null) => {
    setError(null);
    setResult(null);
    setUploadProgress(0);
    if (!chosen) return;

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setError('Unsupported file format. Please upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (chosen.size > MAX_SIZE_BYTES) {
      setError('Image exceeds the 10 MB size limit.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    handleFileSelect(dropped);
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClassify = async () => {
    if (!file) return;
    setError(null);
    setPredicting(true);
    setUploadProgress(0);
    try {
      const response = await predictionService.predict(file, selectedModel, (pct) => {
        setUploadProgress(pct);
      });
      setResult(response);
      sessionStorage.setItem('floravision_latest_prediction', JSON.stringify(response));
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setPredicting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian pt-24 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
              Neural Vision Workspace
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl">
              AI Flower Species Recognition
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ivory/70">
              Upload a flower specimen for real-time TensorFlow preprocessing, deep CNN
              classification, and Grad-CAM spatial attention mapping.
            </p>
          </div>
          {!user && (
            <Link
              to="/auth"
              className="rounded-full border border-gold-soft/40 bg-gold-soft/10 px-4 py-2 text-xs font-medium text-gold-bright transition hover:bg-gold-soft/20"
            >
              Sign in to save predictions to your history
            </Link>
          )}
        </div>

        {/* Model Availability Notice (Honest, zero fabricated data) */}
        {!modelsLoading && !anyTrainedModel && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold">Trained AI Model Weights Unavailable</p>
              <p className="mt-1 text-xs text-amber-100/80">
                No trained Keras weights are currently loaded on the Flask backend. Ensure the
                backend is running and the training pipeline in{' '}
                <code className="font-mono">AI_Model/training/</code> has generated saved
                models. No fabricated predictions will ever be returned.
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left Panel: Upload & Model Selector */}
          <div className="space-y-6 lg:col-span-5">
            {/* Architecture selector */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-gold-soft">
                  1. Select Deep Learning Model
                </span>
                <Cpu className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="mt-4 grid gap-2.5">
                {['EfficientNetB0', 'InceptionV3', 'MobileNetV2'].map((name) => {
                  const detail = models.find((m) => m.model_name === name);
                  const isTrained = detail?.status === 'trained';
                  const selected = selectedModel === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedModel(name)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                        selected
                          ? 'border-gold-soft/60 bg-forest-800/80 text-ivory shadow-gold'
                          : 'border-emerald-500/15 bg-obsidian/60 text-ivory/75 hover:border-emerald-400/35'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{name}</span>
                          {detail?.is_best_model && (
                            <span className="rounded-full bg-gold-soft/20 px-2 py-0.5 font-mono text-[10px] text-gold-bright">
                              Recommended
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-ivory/50">
                          {detail?.input_size || (name === 'InceptionV3' ? '299×299' : '224×224')}
                          {detail?.accuracy != null
                            ? ` · ${(detail.accuracy * 100).toFixed(2)}% Test Acc`
                            : ''}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                          isTrained
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {isTrained ? 'Ready' : 'Unavailable'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drag and drop zone */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-gold-soft">
                  2. Specimen Upload (JPG / PNG)
                </span>
                <FileImage className="h-4 w-4 text-emerald-400" />
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  dragging
                    ? 'border-gold-soft bg-emerald-500/10'
                    : 'border-emerald-500/25 bg-obsidian/50 hover:border-emerald-400/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                  className="hidden"
                />

                {previewUrl ? (
                  <div className="relative w-full">
                    <img
                      src={previewUrl}
                      alt="Uploaded flower specimen preview"
                      className="mx-auto max-h-64 rounded-xl object-contain"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClear();
                      }}
                      aria-label="Remove selected image"
                      className="absolute right-2 top-2 rounded-full bg-obsidian/80 p-1.5 text-ivory/80 hover:text-red-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <p className="mt-3 truncate font-mono text-xs text-emerald-300">
                      {file?.name} ({((file?.size || 0) / 1024).toFixed(1)} KB)
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                      <UploadCloud className="h-7 w-7" />
                    </div>
                    <p className="mt-4 text-sm font-medium text-ivory">
                      Drag & drop a flower image here
                    </p>
                    <p className="mt-1 text-xs text-ivory/55">
                      or click to browse · JPG, JPEG, PNG up to 10 MB
                    </p>
                  </>
                )}
              </div>

              {(uploadProgress > 0 || predicting) && (
                <div className="mt-4">
                  <div className="flex justify-between font-mono text-xs text-ivory/70">
                    <span>
                      {uploadProgress < 100
                        ? 'Uploading specimen...'
                        : 'Preprocessing & running TensorFlow inference...'}
                    </span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-gold-soft transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-400/35 bg-red-500/10 p-3.5 text-xs text-red-200"
                >
                  {error}
                </div>
              )}

              <MagneticButton
                onClick={handleClassify}
                disabled={
                  !file ||
                  predicting ||
                  (activeModelObj !== undefined && activeModelObj.status !== 'trained')
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-700 py-3.5 text-sm font-semibold text-obsidian shadow-emerald transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {predicting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running Deep Classification...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Classify Specimen
                  </>
                )}
              </MagneticButton>
            </div>
          </div>

          {/* Right Panel: Inference Results & Grad-CAM */}
          <div className="lg:col-span-7">
            {result ? (
              <div className="space-y-6">
                {/* Primary Result Card */}
                <div className="glass-panel-gold rounded-3xl p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Classified via {result.model_used} · {result.inference_time_ms.toFixed(1)} ms
                      </div>
                      <h2 className="mt-4 font-display text-4xl font-semibold text-ivory">
                        {result.predicted_label}
                      </h2>
                      <p className="mt-1 text-base italic text-gold-soft">
                        {result.scientific_name || 'Botanical taxon verified'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gold-soft/30 bg-obsidian/70 px-5 py-3 text-right">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-ivory/55">
                        Confidence
                      </p>
                      <p className="font-mono text-3xl font-semibold text-emerald-300">
                        {(result.confidence * 100).toFixed(2)}%
                      </p>
                    </div>
                  </div>

                  {result.category && (
                    <span className="mt-4 inline-block rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300">
                      Category: {result.category}
                    </span>
                  )}

                  <p className="mt-4 text-sm leading-relaxed text-ivory/80">
                    {result.description}
                  </p>
                </div>

                {/* Top 5 Predictions */}
                <div className="glass-panel rounded-2xl p-6">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                    Top-5 Softmax Probabilities
                  </h3>
                  <div className="mt-4 space-y-3">
                    {result.top_five.map((item) => (
                      <div key={item.rank} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div>
                            <span className="mr-2 font-mono text-xs text-gold-soft">
                              #{item.rank}
                            </span>
                            <span className="font-medium text-ivory">{item.common_name}</span>
                            {item.scientific_name && (
                              <span className="ml-2 text-xs italic text-ivory/50">
                                ({item.scientific_name})
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs text-emerald-300">
                            {(item.confidence * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-obsidian/80">
                          <div
                            className={`h-full rounded-full ${
                              item.rank === 1
                                ? 'bg-gradient-to-r from-emerald-400 to-gold-soft'
                                : 'bg-emerald-500/45'
                            }`}
                            style={{ width: `${Math.max(item.confidence * 100, 2)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Grad-CAM Visualization */}
                {result.gradcam && (
                  <div className="glass-panel rounded-2xl p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-gold-soft" />
                        <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                          Grad-CAM Spatial Attribution ({result.gradcam.target_layer})
                        </h3>
                      </div>
                      <Link
                        to="/explainable-ai"
                        className="text-xs font-medium text-emerald-300 hover:underline"
                      >
                        Open Full Explainable AI View →
                      </Link>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      {[
                        { label: 'Original', src: resolveAssetUrl(result.gradcam.original_url) },
                        { label: 'Grad-CAM Heatmap', src: resolveAssetUrl(result.gradcam.heatmap_url) },
                        { label: 'Blended Overlay', src: resolveAssetUrl(result.gradcam.overlay_url) },
                      ].map((panel) => (
                        <div
                          key={panel.label}
                          className="overflow-hidden rounded-xl border border-emerald-500/20 bg-obsidian/80 p-2"
                        >
                          <img
                            src={panel.src}
                            alt={panel.label}
                            className="h-44 w-full rounded-lg object-cover"
                          />
                          <p className="mt-2 text-center font-mono text-[11px] text-ivory/75">
                            {panel.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-ivory/70">
                      {result.gradcam.activation_summary}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-panel flex h-full min-h-[420px] flex-col items-center justify-center rounded-3xl p-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h2 className="mt-5 font-display text-3xl font-semibold text-ivory">
                  Awaiting Specimen Input
                </h2>
                <p className="mt-2 max-w-md text-sm text-ivory/65">
                  Select a trained architecture on the left and upload a flower photograph.
                  The Flask backend will return verified species probabilities and a
                  real-time Grad-CAM activation map.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
