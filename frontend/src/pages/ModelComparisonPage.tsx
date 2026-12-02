import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Award, Cpu, Gauge, Timer } from 'lucide-react';
import { extractApiError, modelService, resolveAssetUrl } from '../services/api';
import type { ModelDetail } from '../types';

export const ModelComparisonPage: React.FC = () => {
  const [models, setModels] = useState<ModelDetail[]>([]);
  const [bestModel, setBestModel] = useState<string | null>(null);
  const [comparisonChart, setComparisonChart] = useState<string | null>(null);
  const [selectedModelName, setSelectedModelName] = useState<string>('EfficientNetB0');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    modelService
      .getModels()
      .then((res) => {
        if (!active) return;
        setModels(res.models);
        setBestModel(res.best_model);
        setComparisonChart(res.comparison_chart);
        if (res.best_model) {
          setSelectedModelName(res.best_model);
        } else if (res.models.length > 0) {
          setSelectedModelName(res.models[0].model_name);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const trainedModels = models.filter((m) => m.status === 'trained');
  const selected = models.find((m) => m.model_name === selectedModelName) || models[0];

  const metricsChartData = trainedModels.map((m) => ({
    name: m.model_name,
    Accuracy: m.accuracy != null ? Number((m.accuracy * 100).toFixed(2)) : 0,
    Precision: m.precision_score != null ? Number((m.precision_score * 100).toFixed(2)) : 0,
    Recall: m.recall_score != null ? Number((m.recall_score * 100).toFixed(2)) : 0,
    F1: m.f1_score != null ? Number((m.f1_score * 100).toFixed(2)) : 0,
  }));

  const speedChartData = trainedModels.map((m) => ({
    name: m.model_name,
    TrainingSec: m.training_time_sec != null ? Number(m.training_time_sec.toFixed(1)) : 0,
    InferenceMs: m.inference_time_ms != null ? Number(m.inference_time_ms.toFixed(1)) : 0,
  }));

  const historyData =
    selected?.training_history?.accuracy.map((acc, idx) => ({
      epoch: `E${idx + 1}`,
      trainAcc: Number((acc * 100).toFixed(2)),
      valAcc: Number(((selected.training_history?.val_accuracy[idx] || 0) * 100).toFixed(2)),
      trainLoss: Number((selected.training_history?.loss[idx] || 0).toFixed(4)),
      valLoss: Number((selected.training_history?.val_loss[idx] || 0).toFixed(4)),
    })) || [];

  return (
    <div className="min-h-screen bg-obsidian pt-24 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
            Empirical Evaluation Suite
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl">
            Transfer Learning Model Comparison
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ivory/70">
            Side-by-side held-out test set evaluation across InceptionV3, MobileNetV2, and
            EfficientNetB0. Every metric below comes directly from actual TensorFlow
            evaluations stored in MySQL and report artifacts.
          </p>
        </div>

        {loading ? (
          <div className="glass-panel mt-10 rounded-2xl p-12 text-center text-sm text-ivory/70">
            Loading evaluation metrics from Flask API...
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-red-400/35 bg-red-500/10 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : trainedModels.length === 0 ? (
          <div className="mt-10 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-6 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold">No Evaluated Models Found Yet</p>
              <p className="mt-1 text-xs text-amber-100/80">
                Run the training and evaluation pipeline to generate genuine accuracy,
                precision, recall, F1, confusion matrices, and classification reports. No
                synthetic metrics are displayed.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-10 space-y-8">
            {/* Summary Cards */}
            <div className="grid gap-6 md:grid-cols-3">
              {models.map((m) => (
                <div
                  key={m.model_name}
                  onClick={() => setSelectedModelName(m.model_name)}
                  className={`cursor-pointer rounded-2xl p-6 transition ${
                    selectedModelName === m.model_name
                      ? 'glass-panel-gold'
                      : 'glass-panel hover:border-emerald-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-semibold text-ivory">
                      {m.model_name}
                    </h2>
                    {m.model_name === bestModel && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft/20 px-2.5 py-0.5 font-mono text-[11px] text-gold-bright">
                        <Award className="h-3 w-3" />
                        Best
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-ivory/50">
                    Input {m.input_size} · {m.parameters_millions ?? '—'}M params
                  </p>

                  {m.status === 'trained' && m.accuracy !== null ? (
                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-obsidian/60 p-3">
                        <p className="text-[11px] text-ivory/50">Accuracy</p>
                        <p className="font-mono text-xl font-semibold text-emerald-300">
                          {(m.accuracy * 100).toFixed(2)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-obsidian/60 p-3">
                        <p className="text-[11px] text-ivory/50">Macro F1</p>
                        <p className="font-mono text-xl font-semibold text-gold-bright">
                          {m.f1_score != null ? (m.f1_score * 100).toFixed(2) + '%' : '—'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-ivory/75">
                        <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                        Prec:{' '}
                        {m.precision_score != null
                          ? (m.precision_score * 100).toFixed(1) + '%'
                          : '—'}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-ivory/75">
                        <Timer className="h-3.5 w-3.5 text-gold-soft" />
                        {m.inference_time_ms != null
                          ? `${m.inference_time_ms.toFixed(1)} ms`
                          : '—'}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-amber-300/80">
                      Status: Unavailable (not yet trained)
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Comparison Charts */}
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="glass-panel rounded-2xl p-6">
                <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                  Accuracy, Precision, Recall & F1-Score (%)
                </h3>
                <div className="mt-5 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metricsChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                      <XAxis dataKey="name" stroke="#a7f3d0" fontSize={12} />
                      <YAxis stroke="#a7f3d0" domain={[0, 100]} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#071f15',
                          borderColor: 'rgba(231,200,115,0.3)',
                          borderRadius: '12px',
                        }}
                      />
                      <Legend />
                      <Bar dataKey="Accuracy" fill="#34d399" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Precision" fill="#e7c873" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Recall" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="F1" fill="#f6df9b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                  Training Duration (s) vs Inference Latency (ms)
                </h3>
                <div className="mt-5 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={speedChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                      <XAxis dataKey="name" stroke="#a7f3d0" fontSize={12} />
                      <YAxis stroke="#a7f3d0" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#071f15',
                          borderColor: 'rgba(231,200,115,0.3)',
                          borderRadius: '12px',
                        }}
                      />
                      <Legend />
                      <Bar
                        dataKey="TrainingSec"
                        name="Training Time (s)"
                        fill="#059669"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="InferenceMs"
                        name="Inference Time (ms)"
                        fill="#e7c873"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Selected Model Deep Dive: Curves, Confusion Matrix, Classification Report */}
            {selected && selected.status === 'trained' && (
              <div className="space-y-8">
                {historyData.length > 0 && (
                  <div className="grid gap-8 lg:grid-cols-2">
                    <div className="glass-panel rounded-2xl p-6">
                      <h3 className="font-mono text-xs uppercase tracking-widest text-emerald-300">
                        {selected.model_name} · Accuracy Curve (%)
                      </h3>
                      <div className="mt-4 h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={historyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                            <XAxis dataKey="epoch" stroke="#a7f3d0" fontSize={11} />
                            <YAxis stroke="#a7f3d0" domain={[0, 100]} fontSize={11} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#071f15',
                                borderColor: 'rgba(52,211,153,0.3)',
                                borderRadius: '12px',
                              }}
                            />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="trainAcc"
                              name="Train Acc"
                              stroke="#34d399"
                              strokeWidth={2}
                            />
                            <Line
                              type="monotone"
                              dataKey="valAcc"
                              name="Val Acc"
                              stroke="#e7c873"
                              strokeWidth={2}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="glass-panel rounded-2xl p-6">
                      <h3 className="font-mono text-xs uppercase tracking-widest text-emerald-300">
                        {selected.model_name} · Cross-Entropy Loss
                      </h3>
                      <div className="mt-4 h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={historyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                            <XAxis dataKey="epoch" stroke="#a7f3d0" fontSize={11} />
                            <YAxis stroke="#a7f3d0" fontSize={11} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#071f15',
                                borderColor: 'rgba(52,211,153,0.3)',
                                borderRadius: '12px',
                              }}
                            />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="trainLoss"
                              name="Train Loss"
                              stroke="#34d399"
                              strokeWidth={2}
                            />
                            <Line
                              type="monotone"
                              dataKey="valLoss"
                              name="Val Loss"
                              stroke="#e7c873"
                              strokeWidth={2}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {/* Report Visualizations + Classification Report */}
                <div className="grid gap-8 lg:grid-cols-12">
                  <div className="glass-panel rounded-2xl p-6 lg:col-span-6">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-gold-soft" />
                      <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                        {selected.model_name} · Confusion Matrix
                      </h3>
                    </div>
                    {selected.report_charts?.confusion_matrix ? (
                      <img
                        src={resolveAssetUrl(selected.report_charts.confusion_matrix)}
                        alt={`${selected.model_name} confusion matrix`}
                        className="mt-4 w-full rounded-xl border border-emerald-500/20"
                      />
                    ) : selected.confusion_matrix ? (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-center font-mono text-xs">
                          <thead>
                            <tr>
                              <th className="p-2 text-left text-ivory/50">True \ Pred</th>
                              {selected.confusion_matrix.labels.slice(0, 8).map((l) => (
                                <th key={l} className="p-2 text-emerald-300">
                                  {l.slice(0, 8)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selected.confusion_matrix.matrix.slice(0, 8).map((row, rIdx) => (
                              <tr key={rIdx} className="border-t border-emerald-500/10">
                                <td className="p-2 text-left text-ivory/80">
                                  {selected.confusion_matrix?.labels[rIdx]?.slice(0, 10)}
                                </td>
                                {row.slice(0, 8).map((val, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`p-2 ${
                                      rIdx === cIdx
                                        ? 'bg-emerald-500/25 font-semibold text-emerald-200'
                                        : 'text-ivory/60'
                                    }`}
                                  >
                                    {val}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="mt-4 text-xs text-ivory/60">
                        Confusion matrix artifact not available.
                      </p>
                    )}
                  </div>

                  <div className="glass-panel rounded-2xl p-6 lg:col-span-6">
                    <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                      {selected.model_name} · Classification Report
                    </h3>
                    {selected.classification_report ? (
                      <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-3 gap-3 text-center font-mono text-xs">
                          <div className="rounded-xl bg-obsidian/70 p-3">
                            <p className="text-ivory/50">Macro Precision</p>
                            <p className="mt-1 text-base text-emerald-300">
                              {(
                                selected.classification_report.macro_avg.precision * 100
                              ).toFixed(2)}
                              %
                            </p>
                          </div>
                          <div className="rounded-xl bg-obsidian/70 p-3">
                            <p className="text-ivory/50">Macro Recall</p>
                            <p className="mt-1 text-base text-emerald-300">
                              {(selected.classification_report.macro_avg.recall * 100).toFixed(
                                2
                              )}
                              %
                            </p>
                          </div>
                          <div className="rounded-xl bg-obsidian/70 p-3">
                            <p className="text-ivory/50">Weighted F1</p>
                            <p className="mt-1 text-base text-gold-bright">
                              {(
                                selected.classification_report.weighted_avg.f1_score * 100
                              ).toFixed(2)}
                              %
                            </p>
                          </div>
                        </div>

                        <div className="max-h-72 overflow-y-auto rounded-xl border border-emerald-500/15">
                          <table className="w-full text-left font-mono text-xs">
                            <thead className="sticky top-0 bg-forest-900 text-ivory/75">
                              <tr>
                                <th className="px-3 py-2">Species</th>
                                <th className="px-3 py-2">Prec</th>
                                <th className="px-3 py-2">Recall</th>
                                <th className="px-3 py-2">F1</th>
                                <th className="px-3 py-2">Sup</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selected.classification_report.per_class_sample.map((row) => (
                                <tr
                                  key={row.class_name}
                                  className="border-t border-emerald-500/10 text-ivory/80"
                                >
                                  <td className="px-3 py-2">{row.class_name}</td>
                                  <td className="px-3 py-2">
                                    {(row.precision * 100).toFixed(1)}%
                                  </td>
                                  <td className="px-3 py-2">
                                    {(row.recall * 100).toFixed(1)}%
                                  </td>
                                  <td className="px-3 py-2 text-emerald-300">
                                    {(row.f1_score * 100).toFixed(1)}%
                                  </td>
                                  <td className="px-3 py-2 text-ivory/55">{row.support}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-4 text-xs text-ivory/60">
                        Classification report unavailable.
                      </p>
                    )}
                  </div>
                </div>

                {comparisonChart && (
                  <div className="glass-panel rounded-2xl p-6">
                    <h3 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                      Generated Evaluation Benchmark Chart
                    </h3>
                    <img
                      src={resolveAssetUrl(comparisonChart)}
                      alt="Model comparison benchmark chart"
                      className="mt-4 max-h-[420px] w-full rounded-xl object-contain"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
