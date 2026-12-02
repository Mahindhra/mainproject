import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Flower2, History, Sparkles, UserCheck } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { AnimatedCounter } from '../animations/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { extractApiError, predictionService, resolveAssetUrl } from '../services/api';
import type { PredictionHistoryItem, UserDashboardStats } from '../types';

export const UserDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [stats, setStats] = useState<UserDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    predictionService
      .getHistory()
      .then((res) => {
        if (!active) return;
        setHistory(res.history);
        setStats(res.stats);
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

  return (
    <DashboardShell
      title="Researcher Dashboard"
      subtitle="Personal classification telemetry, prediction archive, and species frequency."
    >
      {loading ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-ivory/70">
          Loading prediction history from MySQL...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-6 text-sm text-red-200">
          {error}
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Total Predictions</span>
                <History className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-ivory">
                <AnimatedCounter value={stats?.total_predictions ?? 0} />
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Average Confidence</span>
                <Sparkles className="h-4 w-4 text-gold-soft" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-emerald-300">
                <AnimatedCounter
                  value={(stats?.average_confidence ?? 0) * 100}
                  decimals={1}
                  suffix="%"
                />
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Top Predicted Species</span>
                <Award className="h-4 w-4 text-gold-soft" />
              </div>
              <p className="mt-3 truncate font-display text-2xl font-semibold text-gold-bright">
                {stats?.top_species || 'None yet'}
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Distinct Species</span>
                <Flower2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-ivory">
                <AnimatedCounter value={stats?.distinct_species_count ?? 0} />
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                Most Recognized Flowers
              </h2>
              {stats && stats.species_distribution.length > 0 ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.species_distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                      <XAxis dataKey="name" stroke="#a7f3d0" fontSize={11} />
                      <YAxis stroke="#a7f3d0" allowDecimals={false} fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#071f15',
                          borderColor: 'rgba(231,200,115,0.3)',
                          borderRadius: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#34d399" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-6 text-sm text-ivory/60">
                  Classify your first specimen to populate species statistics.
                </p>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                Monthly Classification Activity
              </h2>
              {stats && stats.monthly_activity.length > 0 ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.monthly_activity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                      <XAxis dataKey="month" stroke="#a7f3d0" fontSize={11} />
                      <YAxis stroke="#a7f3d0" allowDecimals={false} fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#071f15',
                          borderColor: 'rgba(231,200,115,0.3)',
                          borderRadius: '12px',
                        }}
                      />
                      <Bar dataKey="predictions" fill="#e7c873" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="mt-6 text-sm text-ivory/60">
                  No monthly activity recorded yet.
                </p>
              )}
            </div>
          </div>

          {/* Account Card + History Table */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="glass-panel rounded-2xl p-6 lg:col-span-4">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-400" />
                <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                  Account Profile
                </h2>
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-ivory/50">Researcher</dt>
                  <dd className="font-medium text-ivory">{user?.full_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ivory/50">Email</dt>
                  <dd className="font-mono text-xs text-ivory/85">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ivory/50">Role</dt>
                  <dd className="font-mono text-xs uppercase text-emerald-300">{user?.role}</dd>
                </div>
              </dl>
              <Link
                to="/recognize"
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-emerald-600/80 py-2.5 text-xs font-semibold text-ivory transition hover:bg-emerald-600"
              >
                New Specimen Classification
              </Link>
            </div>

            <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                Prediction History
              </h2>
              {history.length === 0 ? (
                <p className="mt-4 text-sm text-ivory/60">
                  No classifications saved yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-emerald-500/15 font-mono text-ivory/55">
                      <tr>
                        <th className="py-2.5 pr-3">Specimen</th>
                        <th className="py-2.5 pr-3">Species</th>
                        <th className="py-2.5 pr-3">Model</th>
                        <th className="py-2.5 pr-3">Confidence</th>
                        <th className="py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-emerald-500/10 text-ivory/85"
                        >
                          <td className="py-2.5 pr-3">
                            <img
                              src={resolveAssetUrl(item.image_url)}
                              alt={item.predicted_species}
                              className="h-10 w-10 rounded-lg object-cover"
                            />
                          </td>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-ivory">{item.predicted_species}</p>
                            <p className="italic text-ivory/50">{item.scientific_name}</p>
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-emerald-300">
                            {item.model_name}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-gold-bright">
                            {(item.confidence * 100).toFixed(2)}%
                          </td>
                          <td className="py-2.5 font-mono text-ivory/55">
                            {new Date(item.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
