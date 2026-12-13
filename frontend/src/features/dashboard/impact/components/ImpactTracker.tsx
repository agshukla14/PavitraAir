import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ImpactSummaryResponse,
  EmissionFactorItem,
  LogActionRequest,
  LocationItem,
} from '@/shared/types';
import { api } from '@/api';
import { useI18n } from '@/context/I18nContext';
import { translateModeKey } from '@/i18n/helpers';
import { RotateCw } from 'lucide-react';
import { ImpactHeader } from './ImpactHeader';
import { ImpactChartSection, ModeChartItem } from './ImpactChartSection';
import { ModalShiftMatrix } from './ModalShiftMatrix';
import { ImpactKpiCards } from './ImpactKpiCards';
import { SingleTripCalculator } from './SingleTripCalculator';
import { ImpactLogModal } from './ImpactLogModal';
import { ImpactHistoryTable } from './ImpactHistoryTable';
import { EmissionFactorsTable } from './EmissionFactorsTable';

interface ImpactTrackerProps {
  location?: LocationItem;
}

export const ImpactTracker: React.FC<ImpactTrackerProps> = ({ location }) => {
  const [data, setData] = useState<ImpactSummaryResponse | null>(null);
  const [factors, setFactors] = useState<EmissionFactorItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [calcBaseline, setCalcBaseline] = useState<string>('petrol_car');
  const [calcAlternative, setCalcAlternative] = useState<string>('metro_rail');
  const [calcDistance, setCalcDistance] = useState<number>(10);

  const [logFormOpen, setLogFormOpen] = useState<boolean>(false);
  const [logBaseline, setLogBaseline] = useState<string>('petrol_car');
  const [logSwitched, setLogSwitched] = useState<string>('metro_rail');
  const [logDistance, setLogDistance] = useState<number>(10);
  const [logTitle, setLogTitle] = useState<string>('');
  const [logNote, setLogNote] = useState<string>('');
  const [submittingLog, setSubmittingLog] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);
  const { t } = useI18n();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, factorsRes] = await Promise.all([
        api.getImpactSummary(),
        api.getEmissionFactors(),
      ]);

      if (summaryRes && summaryRes.data) {
        setData(summaryRes.data);
        if (summaryRes.data.baseline?.baseline_mode) {
          setCalcBaseline(summaryRes.data.baseline.baseline_mode);
          setLogBaseline(summaryRes.data.baseline.baseline_mode);
        }
        if (summaryRes.data.baseline?.one_way_km) {
          setCalcDistance(Math.round(summaryRes.data.baseline.one_way_km));
          setLogDistance(Math.round(summaryRes.data.baseline.one_way_km));
        }
      } else {
        setError('Could not load carbon footprint data.');
      }

      if (factorsRes && factorsRes.data) {
        setFactors(factorsRes.data);
      }
    } catch (err: unknown) {
      console.error('Failed to load impact data:', err);
      const msg = err instanceof Error ? err.message : 'Failed to connect to the impact tracker service.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const summaryRes = await api.getImpactSummary();
      if (summaryRes && summaryRes.data) {
        setData(summaryRes.data);
      }
    } catch (err: unknown) {
      console.error('Failed to refresh impact data:', err);
      const msg = err instanceof Error ? err.message : 'Failed to refresh data.';
      setError(msg);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (logDistance <= 0) {
      setError('Distance must be greater than zero.');
      return;
    }
    setSubmittingLog(true);
    setError(null);

    const payload: LogActionRequest = {
      action_type: 'transit_switch',
      baseline_mode: logBaseline,
      switched_mode: logSwitched,
      distance_km: logDistance,
      title: logTitle.trim() || undefined,
      note: logNote.trim() || undefined,
    };

    try {
      const res = await api.logSustainabilityAction(payload);
      if (res && res.data) {
        setSuccessMessage(t('impact.loggedToast', { val: res.data.co2_saved_kg.toFixed(2) }));
        setLogFormOpen(false);
        setLogTitle('');
        setLogNote('');
        await loadData();
      }
    } catch (err: unknown) {
      console.error('Failed to log action:', err);
      const msg = err instanceof Error ? err.message : 'Failed to record impact action.';
      setError(msg);
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleDeleteLog = async (id: number) => {
    if (!window.confirm(t('impact.confirmDelete'))) return;
    setDeletingId(id);
    try {
      await api.deleteSustainabilityAction(id);
      setSuccessMessage(t('impact.deleted'));
      await loadData();
    } catch (err: unknown) {
      console.error('Failed to delete impact log:', err);
      const msg = err instanceof Error ? err.message : 'Failed to delete entry.';
      setError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const baselineFactor = useMemo(
    () => factors.find((f) => f.mode_key === calcBaseline)?.factor_kg_co2_per_km || 0.19,
    [factors, calcBaseline]
  );
  const altFactor = useMemo(
    () => factors.find((f) => f.mode_key === calcAlternative)?.factor_kg_co2_per_km || 0.04,
    [factors, calcAlternative]
  );
  const calcBaselineCo2 = calcDistance * baselineFactor;
  const calcAlternativeCo2 = calcDistance * altFactor;
  const calcSavedCo2 = Math.max(0, calcBaselineCo2 - calcAlternativeCo2);

  const chartData: ModeChartItem[] = useMemo(() => {
    if (!data?.mode_comparisons) return [];
    return data.mode_comparisons.map((item) => {
      const translated = translateModeKey(item.mode_key, t, item.display_name.split(' (')[0]);
      return {
        name: translated,
        fullName: translated,
        annualCo2: item.annual_co2_kg,
        savings: item.potential_annual_savings_kg,
        isBaseline: item.is_user_baseline,
        factor: item.factor_kg_co2_per_km,
        category: item.category,
      };
    });
  }, [data?.mode_comparisons, t]);

  const maxPotentialSavings = useMemo(() => {
    if (!data?.mode_comparisons) return 0;
    return Math.max(...data.mode_comparisons.map((m) => m.potential_annual_savings_kg), 0);
  }, [data?.mode_comparisons]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in-50 duration-200">
      <ImpactHeader
        location={location}
        refreshing={refreshing}
        loading={loading}
        onRefresh={handleRefresh}
        onOpenLogModal={() => {
          setLogBaseline(calcBaseline);
          setLogSwitched(calcAlternative);
          setLogDistance(calcDistance);
          setLogFormOpen(true);
        }}
        successMessage={successMessage}
        onDismissSuccess={() => setSuccessMessage(null)}
        error={error}
        onDismissError={() => setError(null)}
      />

      {loading && !data ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <RotateCw className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs font-medium text-slate-500">{t('impact.loading')}</span>
        </div>
      ) : data ? (
        <>
          <ImpactKpiCards data={data} maxPotentialSavings={maxPotentialSavings} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ImpactChartSection chartData={chartData} weeklyKm={data.baseline.weekly_km} />
            <ModalShiftMatrix
              modeComparisons={data.mode_comparisons}
              baselineDisplayName={data.baseline.baseline_display_name}
              baselineAnnualCo2={data.baseline.annual_co2_kg}
            />
          </div>

          <SingleTripCalculator
            calcBaseline={calcBaseline}
            setCalcBaseline={setCalcBaseline}
            calcAlternative={calcAlternative}
            setCalcAlternative={setCalcAlternative}
            calcDistance={calcDistance}
            setCalcDistance={setCalcDistance}
            calcBaselineCo2={calcBaselineCo2}
            calcAlternativeCo2={calcAlternativeCo2}
            calcSavedCo2={calcSavedCo2}
            onRecordInLog={() => {
              setLogBaseline(calcBaseline);
              setLogSwitched(calcAlternative);
              setLogDistance(calcDistance);
              setLogFormOpen(true);
            }}
          />

          <ImpactHistoryTable
            logs={data.recent_logs || []}
            deletingId={deletingId}
            onDeleteLog={handleDeleteLog}
          />

          <EmissionFactorsTable
            scientificDistinctionNote={data.scientific_distinction_note}
            methodologyDisclosure={data.methodology_disclosure}
            factors={factors}
            showMethodology={showMethodology}
            onToggleMethodology={() => setShowMethodology(!showMethodology)}
          />

          {logFormOpen && (
            <ImpactLogModal
              logFormOpen={logFormOpen}
              onClose={() => setLogFormOpen(false)}
              logBaseline={logBaseline}
              setLogBaseline={setLogBaseline}
              logSwitched={logSwitched}
              setLogSwitched={setLogSwitched}
              logDistance={logDistance}
              setLogDistance={setLogDistance}
              logTitle={logTitle}
              setLogTitle={setLogTitle}
              logNote={logNote}
              setLogNote={setLogNote}
              submittingLog={submittingLog}
              onSubmit={handleCreateLog}
            />
          )}
        </>
      ) : null}
    </div>
  );
};
