import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, Layers, Sparkles } from 'lucide-react';
import type { PredictionResult } from '../types';
import { resolveAssetUrl } from '../services/api';

export const ExplainableAIPage: React.FC = () => {
  const [latest, setLatest] = useState<PredictionResult | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('floravision_latest_prediction');
    if (raw) {
      try {
        setLatest(JSON.parse(raw) as PredictionResult);
      } catch {
        setLatest(null);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-obsidian pt-24 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
              Explainable Artificial Intelligence
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl">
              Grad-CAM Spatial Visual Attribution
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-ivory/70">
              Gradient-weighted Class Activation Mapping computes the gradient of the
              winning class score with respect to the final convolutional feature maps,
              revealing which petals, stamens, and textures drove the prediction.
            </p>
          </div>
          <Link
            to="/recognize"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 px-5 py-2.5 text-sm font-semibold text-obsidian shadow-emerald"
          >
            Analyze New Specimen
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Scientific Explanation Cards */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: 'Step 01',
              title: 'Convolutional Feature Gradients',
              body: 'Backpropagates the target flower class logit into the last spatial conv tensor (e.g., top_conv / mixed10 / Conv_1).',
            },
            {
              step: 'Step 02',
              title: 'Global Average Pooling Weights',
              body: 'Pools gradients across height and width to compute importance weights α_k for each feature channel.',
            },
            {
              step: 'Step 03',
              title: 'ReLU Activation & Overlay',
              body: 'Applies ReLU to retain positive species evidence, upsamples to image dimensions, and blends the Jet colormap.',
            },
          ].map((item) => (
            <div key={item.step} className="glass-panel rounded-2xl p-6">
              <span className="font-mono text-xs text-gold-soft">{item.step}</span>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ivory">
                {item.title}
              </h2>
              <p className="mt-2 text-sm text-ivory/70">{item.body}</p>
            </div>
          ))}
        </div>

        {/* Live Grad-CAM Session Viewer */}
        <div className="mt-10">
          {latest?.gradcam ? (
            <div className="glass-panel-gold rounded-3xl p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-xs uppercase tracking-wider text-emerald-300">
                    Active Session Attribution · {latest.model_used}
                  </span>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-ivory">
                    {latest.predicted_label}{' '}
                    <span className="text-lg italic text-gold-soft">
                      ({(latest.confidence * 100).toFixed(2)}%)
                    </span>
                  </h2>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs">
                  <div className="rounded-xl bg-obsidian/70 px-4 py-2">
                    <span className="text-ivory/50">Target Layer: </span>
                    <span className="text-emerald-300">{latest.gradcam.target_layer}</span>
                  </div>
                  <div className="rounded-xl bg-obsidian/70 px-4 py-2">
                    <span className="text-ivory/50">Peak Focus: </span>
                    <span className="text-gold-bright">{latest.gradcam.peak_region}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {[
                  {
                    title: '1. Original Specimen',
                    caption: 'Unmodified RGB input passed into preprocessing.',
                    src: resolveAssetUrl(latest.gradcam.original_url),
                  },
                  {
                    title: '2. Grad-CAM Heatmap',
                    caption: 'Warm amber/red pixels indicate highest positive gradient weight.',
                    src: resolveAssetUrl(latest.gradcam.heatmap_url),
                  },
                  {
                    title: '3. Combined Explanation',
                    caption: 'Spatial overlay aligning model attention with flower anatomy.',
                    src: resolveAssetUrl(latest.gradcam.overlay_url),
                  },
                ].map((panel) => (
                  <div
                    key={panel.title}
                    className="rounded-2xl border border-emerald-500/20 bg-obsidian/75 p-4"
                  >
                    <img
                      src={panel.src}
                      alt={panel.title}
                      className="h-64 w-full rounded-xl object-cover"
                    />
                    <h3 className="mt-3 text-sm font-semibold text-ivory">{panel.title}</h3>
                    <p className="mt-1 text-xs text-ivory/60">{panel.caption}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-obsidian/60 p-5">
                <Layers className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="text-sm font-medium text-ivory">
                    Anatomical Region Interpretation ({latest.gradcam.high_attention_coverage_pct.toFixed(1)}% high-attention area)
                  </p>
                  <p className="mt-1 text-sm text-ivory/75">
                    {latest.gradcam.activation_summary}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-soft/30 bg-gold-soft/10 text-gold-soft">
                <Eye className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-3xl font-semibold text-ivory">
                No Grad-CAM Specimen in Current Session
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-ivory/65">
                Upload and classify a flower photograph in the Recognition Workspace to
                generate a live Grad-CAM heatmap and spatial region explanation.
              </p>
              <Link
                to="/recognize"
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-6 py-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/25"
              >
                <Sparkles className="h-4 w-4" />
                Go to AI Recognition
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
