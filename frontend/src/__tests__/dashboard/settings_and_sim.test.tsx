import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProfileSettingsTab } from '@/features/dashboard/settings/components/ProfileSettingsTab';
import { HouseholdSettingsTab } from '@/features/dashboard/settings/components/HouseholdSettingsTab';
import { LifestyleSettingsTab } from '@/features/dashboard/settings/components/LifestyleSettingsTab';
import { EnvironmentalSettingsTab } from '@/features/dashboard/settings/components/EnvironmentalSettingsTab';
import { SimulatorControls } from '@/features/dashboard/simulator/components/SimulatorControls';
import { ImpactLogModal } from '@/features/dashboard/impact/components/ImpactLogModal';
import { SingleTripCalculator } from '@/features/dashboard/impact/components/SingleTripCalculator';
import { PlannerProgress } from '@/features/dashboard/planner/components/PlannerProgress';
import { ChatHeader } from '@/features/dashboard/chat/components/ChatHeader';

describe('Settings Tabs and Simulation Controls Coverage', () => {
  it('ProfileSettingsTab renders and submits', () => {
    const setFullName = vi.fn();
    const setAgeGroup = vi.fn();
    const setHouseholdSize = vi.fn();
    const setSearchQuery = vi.fn();
    const onSelectLocation = vi.fn();
    const onSubmit = vi.fn((e) => e.preventDefault());

    render(
      <ProfileSettingsTab
        fullName="Citizen Test"
        setFullName={setFullName}
        email="test@pavitraair.org"
        ageGroup="18–35"
        setAgeGroup={setAgeGroup}
        ageGroups={['18–35', '36–60']}
        householdSize={2}
        setHouseholdSize={setHouseholdSize}
        city="Delhi"
        state="Delhi"
        country="India"
        latitude={28.6}
        longitude={77.2}
        searchQuery="No"
        setSearchQuery={setSearchQuery}
        searchResults={[{ name: 'Noida', display_name: 'Noida, UP', state: 'UP', country: 'India', latitude: 28.5, longitude: 77.3 }]}
        isSearching={false}
        onSelectLocation={onSelectLocation}
        isSaving={false}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByDisplayValue('Citizen Test')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Updated Name' } });
    expect(setFullName).toHaveBeenCalledWith('Updated Name');

    const selectLocBtn = screen.getByText('Noida, UP');
    fireEvent.click(selectLocBtn);
    expect(onSelectLocation).toHaveBeenCalled();

    const saveBtn = screen.getByRole('button', { name: /Save Changes/i });
    fireEvent.click(saveBtn);
    expect(onSubmit).toHaveBeenCalled();
  });

  it('HouseholdSettingsTab adjusts counts', () => {
    const setChildren = vi.fn();
    const setTeenagers = vi.fn();
    const setAdults = vi.fn();
    const setElderly = vi.fn();
    const onSubmitH = vi.fn((e) => e.preventDefault());

    render(
      <HouseholdSettingsTab
        childrenCount={1}
        setChildrenCount={setChildren}
        teenagersCount={1}
        setTeenagersCount={setTeenagers}
        adultsCount={2}
        setAdultsCount={setAdults}
        elderlyCount={1}
        setElderlyCount={setElderly}
        isSaving={false}
        onSubmit={onSubmitH}
      />
    );

    expect(screen.getByText('Save Household Data')).toBeInTheDocument();
    const plusBtns = screen.getAllByRole('button', { name: '+' });
    fireEvent.click(plusBtns[0]); // children
    expect(setChildren).toHaveBeenCalledWith(2);
    fireEvent.click(plusBtns[1]); // teenagers
    expect(setTeenagers).toHaveBeenCalledWith(2);
    fireEvent.click(plusBtns[2]); // adults
    expect(setAdults).toHaveBeenCalledWith(3);
    fireEvent.click(plusBtns[3]); // elderly
    expect(setElderly).toHaveBeenCalledWith(2);

    const minusBtns = screen.getAllByRole('button', { name: '-' });
    fireEvent.click(minusBtns[0]);
    expect(setChildren).toHaveBeenCalledWith(0);
    fireEvent.click(minusBtns[1]);
    expect(setTeenagers).toHaveBeenCalledWith(0);
    fireEvent.click(minusBtns[2]);
    expect(setAdults).toHaveBeenCalledWith(1);
    fireEvent.click(minusBtns[3]);
    expect(setElderly).toHaveBeenCalledWith(0);
  });

  it('LifestyleSettingsTab renders and selects values', () => {
    const setOccupation = vi.fn();
    const setTransport = vi.fn();
    const setDistance = vi.fn();
    const setCommuteTime = vi.fn();
    const setOutdoorTime = vi.fn();
    const setExercise = vi.fn();
    const onSubmitL = vi.fn((e) => e.preventDefault());

    render(
      <LifestyleSettingsTab
        occupation="Worker"
        setOccupation={setOccupation}
        occupations={['Worker']}
        transportationMethod="Bus"
        setTransportationMethod={setTransport}
        transportMethods={['Bus', 'Car']}
        commuteDistance="5 km"
        setCommuteDistance={setDistance}
        commuteDistances={['5 km', '10 km']}
        commuteTime="Morning"
        setCommuteTime={setCommuteTime}
        commuteTimes={['Morning', 'Evening']}
        outdoorTime="1 hr"
        setOutdoorTime={setOutdoorTime}
        outdoorTimes={['1 hr', '2 hrs']}
        exerciseFrequency="Daily"
        setExerciseFrequency={setExercise}
        exerciseFrequencies={['Daily', 'Weekly']}
        isSaving={false}
        onSubmit={onSubmitL}
      />
    );

    expect(screen.getByText('Save Lifestyle Habits')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Primary Commute Mode/i), { target: { value: 'Car' } });
    expect(setTransport).toHaveBeenCalledWith('Car');

    fireEvent.change(screen.getByLabelText(/Daily Commute Distance/i), { target: { value: '10 km' } });
    expect(setDistance).toHaveBeenCalledWith('10 km');

    fireEvent.change(screen.getByLabelText(/Typical Commute Window/i), { target: { value: 'Evening' } });
    expect(setCommuteTime).toHaveBeenCalledWith('Evening');

    fireEvent.change(screen.getByLabelText(/Outdoor Time/i), { target: { value: '2 hrs' } });
    expect(setOutdoorTime).toHaveBeenCalledWith('2 hrs');

    fireEvent.change(screen.getByLabelText(/Exercise Frequency/i), { target: { value: 'Weekly' } });
    expect(setExercise).toHaveBeenCalledWith('Weekly');
  });

  it('EnvironmentalSettingsTab renders correctly', () => {
    const setWorkEnv = vi.fn();
    const setPurifier = vi.fn();
    const onToggleInterest = vi.fn();
    const onToggleConcern = vi.fn();
    const onSubmit = vi.fn((e) => e.preventDefault());

    render(
      <EnvironmentalSettingsTab
        workEnvironment="Indoor"
        setWorkEnvironment={setWorkEnv}
        hasAirPurifier={false}
        setHasAirPurifier={setPurifier}
        sustainabilityInterests={['Solar']}
        sustainabilityOptions={['Solar', 'Transit']}
        onToggleInterest={onToggleInterest}
        environmentalConcerns={['smog']}
        concernOptions={[{ id: 'smog', label: 'Smog' }]}
        onToggleConcern={onToggleConcern}
        isSaving={false}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText('Save Preferences')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Solar'));
    expect(onToggleInterest).toHaveBeenCalledWith('Solar');

    fireEvent.click(screen.getByText('Smog'));
    expect(onToggleConcern).toHaveBeenCalledWith('smog');
  });

  it('SimulatorControls and ImpactLogModal render and interact', () => {
    const setBaseline = vi.fn();
    const setTarget = vi.fn();
    const setKm = vi.fn();
    const setDays = vi.fn();
    const setWfh = vi.fn();
    const setAvoid = vi.fn();
    const onExec = vi.fn();
    const onClear = vi.fn();

    render(
      <SimulatorControls
        baselineMode="petrol_car"
        setBaselineMode={setBaseline}
        targetMode="metro_rail"
        setTargetMode={setTarget}
        oneWayKm={15}
        setOneWayKm={setKm}
        workingDays={5}
        setWorkingDays={setDays}
        wfhDays={1}
        setWfhDays={setWfh}
        peakAvoidance={false}
        setPeakAvoidance={setAvoid}
        runningSimulation={false}
        onExecuteSimulation={onExec}
        onClearPreset={onClear}
      />
    );

    expect(screen.getByText('Custom Scenario Parameters')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/1. Baseline Commute Mode/i), { target: { value: 'diesel_car' } });
    expect(setBaseline).toHaveBeenCalledWith('diesel_car');

    fireEvent.change(screen.getByLabelText(/2. Target \/ Simulated Mode/i), { target: { value: 'electric_vehicle' } });
    expect(setTarget).toHaveBeenCalledWith('electric_vehicle');

    fireEvent.change(screen.getByLabelText(/3. One-Way Distance/i), { target: { value: '25' } });
    expect(setKm).toHaveBeenCalledWith(25);

    fireEvent.change(screen.getByLabelText(/4. Working Days \/ Week/i), { target: { value: '6' } });
    expect(setDays).toHaveBeenCalledWith(6);

    fireEvent.change(screen.getByLabelText(/5. Work from Home/i), { target: { value: '2' } });
    expect(setWfh).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByLabelText(/Avoid 7–10 AM/i));
    expect(setAvoid).toHaveBeenCalledWith(true);

    const simRunBtn = screen.getByRole('button', { name: /Recalculate Scenario/i });
    fireEvent.click(simRunBtn);
    expect(onExec).toHaveBeenCalled();

    const applyBtn = screen.getByRole('button', { name: /Apply Changes/i });
    fireEvent.click(applyBtn);

    const onCloseLog = vi.fn();
    const onSubmitLog = vi.fn((e) => e.preventDefault());
    const setLogBaseline = vi.fn();
    const setLogSwitched = vi.fn();
    const setLogTitle = vi.fn();
    const setLogDistance = vi.fn();

    render(
      <ImpactLogModal
        logFormOpen={true}
        onClose={onCloseLog}
        logBaseline="petrol_car"
        setLogBaseline={setLogBaseline}
        logSwitched="metro_rail"
        setLogSwitched={setLogSwitched}
        logDistance={12}
        setLogDistance={setLogDistance}
        logTitle="My Trip"
        setLogTitle={setLogTitle}
        logNote=""
        setLogNote={vi.fn()}
        submittingLog={false}
        onSubmit={onSubmitLog}
      />
    );

    expect(screen.getByText('Log a Sustainable Trip Action')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/From \(Baseline Mode\)/i), { target: { value: 'diesel_car' } });
    expect(setLogBaseline).toHaveBeenCalledWith('diesel_car');

    fireEvent.change(screen.getByLabelText(/To \(Switched Mode\)/i), { target: { value: 'electric_vehicle' } });
    expect(setLogSwitched).toHaveBeenCalledWith('electric_vehicle');

    fireEvent.change(screen.getByLabelText(/Distance \(km\)/i), { target: { value: '20' } });
    expect(setLogDistance).toHaveBeenCalledWith(20);

    fireEvent.change(screen.getByLabelText(/Action Title/i), { target: { value: 'EV commute' } });
    expect(setLogTitle).toHaveBeenCalledWith('EV commute');

    const submitBtn = screen.getByRole('button', { name: /Save Action to History/i });
    fireEvent.click(submitBtn);
    expect(onSubmitLog).toHaveBeenCalled();

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);
    expect(onCloseLog).toHaveBeenCalled();
  });

  it('SingleTripCalculator, PlannerProgress, and ChatHeader render and interact', () => {
    const setCalcBase = vi.fn();
    const setCalcAlt = vi.fn();
    const setCalcDist = vi.fn();
    const onRecord = vi.fn();

    render(
      <SingleTripCalculator
        calcBaseline="petrol_car"
        setCalcBaseline={setCalcBase}
        calcAlternative="metro_rail"
        setCalcAlternative={setCalcAlt}
        calcDistance={15}
        setCalcDistance={setCalcDist}
        calcBaselineCo2={2.55}
        calcAlternativeCo2={0.22}
        calcSavedCo2={2.33}
        onRecordInLog={onRecord}
      />
    );

    expect(screen.getByText('Single-Trip Shift Simulator')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/1. From \(Baseline Mode\)/i), { target: { value: 'diesel_car' } });
    expect(setCalcBase).toHaveBeenCalledWith('diesel_car');

    fireEvent.change(screen.getByLabelText(/2. To/i), { target: { value: 'electric_vehicle' } });
    expect(setCalcAlt).toHaveBeenCalledWith('electric_vehicle');

    fireEvent.change(screen.getByLabelText(/3. Trip Distance/i), { target: { value: '25' } });
    expect(setCalcDist).toHaveBeenCalledWith(25);

    const logShiftBtn = screen.getByRole('button', { name: /Record In My Log/i });
    fireEvent.click(logShiftBtn);
    expect(onRecord).toHaveBeenCalled();

    // PlannerProgress
    const setSlot = vi.fn();
    render(
      <PlannerProgress
        plan={{ completion_percentage: 60, completed_items: 3, total_items: 5, summary: 'Focus on indoor air today' } as any}
        activeSlotFilter="all"
        setActiveSlotFilter={setSlot}
        morningCount={2}
        afternoonCount={2}
        eveningCount={1}
      />
    );

    expect(screen.getByText(/Today's Action Progress/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Morning/i }));
    expect(setSlot).toHaveBeenCalledWith('morning');
    fireEvent.click(screen.getByRole('button', { name: /Afternoon/i }));
    expect(setSlot).toHaveBeenCalledWith('afternoon');
    fireEvent.click(screen.getByRole('button', { name: /Evening/i }));
    expect(setSlot).toHaveBeenCalledWith('evening');
    fireEvent.click(screen.getByRole('button', { name: /All Time Slots/i }));
    expect(setSlot).toHaveBeenCalledWith('all');

    // ChatHeader
    const onLangChange = vi.fn();
    const onClearHistory = vi.fn();
    render(
      <ChatHeader
        location={{ name: 'Delhi', state: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2, display_name: 'Delhi, India' }}
        airQuality={{ aqi: 150, category: 'Unhealthy' } as any}
        weather={{ temperature: 24 } as any}
        language="en"
        onLanguageChange={onLangChange}
        onClearHistory={onClearHistory}
      />
    );

    expect(screen.getByText('Air Quality & Lifestyle Assistant')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'हिंदी' }));
    expect(onLangChange).toHaveBeenCalledWith('hi');
    fireEvent.click(screen.getByRole('button', { name: 'ગુજરાતી' }));
    expect(onLangChange).toHaveBeenCalledWith('gu');

    const clearBtn = screen.getByRole('button', { name: /Reset conversation/i });
    fireEvent.click(clearBtn);
    expect(onClearHistory).toHaveBeenCalled();
  });
});
