'use client';

import { useState, useEffect, useCallback } from 'react';

interface BreathingExerciseProps {
    isOpen: boolean;
    onClose: () => void;
}

type BreathingPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

interface Exercise {
    name: string;
    description: string;
    pattern: { inhale: number; hold: number; exhale: number; rest: number };
}

const exercises: Exercise[] = [
    {
        name: '4-7-8 Relaxing',
        description: 'Great for calming anxiety',
        pattern: { inhale: 4, hold: 7, exhale: 8, rest: 0 }
    },
    {
        name: 'Box Breathing',
        description: 'Used by Navy SEALs for focus',
        pattern: { inhale: 4, hold: 4, exhale: 4, rest: 4 }
    },
    {
        name: 'Simple Calm',
        description: 'Easy and gentle breathing',
        pattern: { inhale: 4, hold: 2, exhale: 6, rest: 0 }
    },
    {
        name: 'Energizing',
        description: 'Quick refresh and alertness',
        pattern: { inhale: 2, hold: 0, exhale: 2, rest: 0 }
    }
];

export default function BreathingExercise({ isOpen, onClose }: BreathingExerciseProps) {
    const [selectedExercise, setSelectedExercise] = useState<Exercise>(exercises[0]);
    const [isRunning, setIsRunning] = useState(false);
    const [phase, setPhase] = useState<BreathingPhase>('inhale');
    const [timeLeft, setTimeLeft] = useState(0);
    const [cycleCount, setCycleCount] = useState(0);
    const [totalCycles, setTotalCycles] = useState(3);

    const getPhaseInstruction = (p: BreathingPhase): string => {
        switch (p) {
            case 'inhale': return 'Breathe In';
            case 'hold': return 'Hold';
            case 'exhale': return 'Breathe Out';
            case 'rest': return 'Rest';
        }
    };

    const getNextPhase = useCallback((currentPhase: BreathingPhase): BreathingPhase => {
        const { pattern } = selectedExercise;
        switch (currentPhase) {
            case 'inhale':
                return pattern.hold > 0 ? 'hold' : 'exhale';
            case 'hold':
                return 'exhale';
            case 'exhale':
                return pattern.rest > 0 ? 'rest' : 'inhale';
            case 'rest':
                return 'inhale';
        }
    }, [selectedExercise]);

    const getPhaseDuration = useCallback((p: BreathingPhase): number => {
        const { pattern } = selectedExercise;
        switch (p) {
            case 'inhale': return pattern.inhale;
            case 'hold': return pattern.hold;
            case 'exhale': return pattern.exhale;
            case 'rest': return pattern.rest;
        }
    }, [selectedExercise]);

    const startExercise = () => {
        setIsRunning(true);
        setPhase('inhale');
        setTimeLeft(selectedExercise.pattern.inhale);
        setCycleCount(0);
    };

    const stopExercise = () => {
        setIsRunning(false);
        setPhase('inhale');
        setTimeLeft(0);
        setCycleCount(0);
    };

    useEffect(() => {
        if (!isRunning) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    const nextPhase = getNextPhase(phase);
                    const nextDuration = getPhaseDuration(nextPhase);

                    // Skip phases with 0 duration
                    if (nextDuration === 0) {
                        const skipToPhase = getNextPhase(nextPhase);
                        setPhase(skipToPhase);
                        return getPhaseDuration(skipToPhase);
                    }

                    // Check if cycle complete
                    if (nextPhase === 'inhale') {
                        setCycleCount(c => {
                            if (c + 1 >= totalCycles) {
                                setIsRunning(false);
                                return 0;
                            }
                            return c + 1;
                        });
                    }

                    setPhase(nextPhase);
                    return nextDuration;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isRunning, phase, getNextPhase, getPhaseDuration, totalCycles]);

    // Reset when exercise changes
    useEffect(() => {
        stopExercise();
    }, [selectedExercise]);

    if (!isOpen) return null;

    const progress = isRunning ? (1 - timeLeft / getPhaseDuration(phase)) * 100 : 0;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                            <span className="text-xl">🧘</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Breathing Exercise</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Calm your mind with guided breathing</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="space-y-6">
                    {!isRunning ? (
                        <>
                            {/* Exercise Selection */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-tertiary)]">
                                    Choose Exercise
                                </label>
                                <div className="grid gap-2">
                                    {exercises.map((ex) => (
                                        <button
                                            key={ex.name}
                                            onClick={() => setSelectedExercise(ex)}
                                            className={`p-3 rounded-xl text-left transition-all ${selectedExercise.name === ex.name
                                                ? 'bg-teal-500/20 border-2 border-teal-500'
                                                : 'bg-[var(--color-bg)] border-2 border-[var(--color-border)] hover:border-teal-500/50'
                                                }`}
                                        >
                                            <div className="font-medium text-[var(--color-text-primary)]">{ex.name}</div>
                                            <div className="text-sm text-[var(--color-text-secondary)]">{ex.description}</div>
                                            <div className="text-xs text-teal-500 mt-1">
                                                {ex.pattern.inhale}s in → {ex.pattern.hold > 0 ? `${ex.pattern.hold}s hold → ` : ''}
                                                {ex.pattern.exhale}s out{ex.pattern.rest > 0 ? ` → ${ex.pattern.rest}s rest` : ''}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Cycles */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Number of Cycles: {totalCycles}
                                </label>
                                <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={totalCycles}
                                    onChange={(e) => setTotalCycles(parseInt(e.target.value))}
                                    className="w-full accent-teal-500"
                                />
                            </div>

                            {/* Start Button */}
                            <button
                                onClick={startExercise}
                                className="w-full py-4 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl font-semibold hover:opacity-90 transition-opacity"
                            >
                                Start Breathing Exercise
                            </button>
                        </>
                    ) : (
                        <>
                            {/* Breathing Animation */}
                            <div className="flex flex-col items-center space-y-6">
                                <div className="relative w-48 h-48">
                                    {/* Outer ring */}
                                    <div className="absolute inset-0 rounded-full border-4 border-[var(--color-border)]" />

                                    {/* Progress ring */}
                                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                                        <circle
                                            cx="96"
                                            cy="96"
                                            r="92"
                                            fill="none"
                                            stroke="url(#gradient)"
                                            strokeWidth="8"
                                            strokeLinecap="round"
                                            strokeDasharray={`${progress * 5.78} 578`}
                                            className="transition-all duration-200"
                                        />
                                        <defs>
                                            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                                <stop offset="0%" stopColor="#14b8a6" />
                                                <stop offset="100%" stopColor="#06b6d4" />
                                            </linearGradient>
                                        </defs>
                                    </svg>

                                    {/* Breathing circle */}
                                    <div
                                        className={`absolute inset-4 rounded-full bg-gradient-to-br from-teal-500/30 to-cyan-500/30 flex items-center justify-center transition-transform duration-1000 ${phase === 'inhale' ? 'scale-100' :
                                            phase === 'exhale' ? 'scale-75' : 'scale-90'
                                            }`}
                                    >
                                        <div className="text-center">
                                            <div className="text-3xl font-bold text-[var(--color-text-primary)]">
                                                {timeLeft}
                                            </div>
                                            <div className="text-sm text-[var(--color-text-secondary)]">
                                                {getPhaseInstruction(phase)}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Cycle Progress */}
                                <div className="text-center">
                                    <div className="text-lg font-semibold text-[var(--color-text-primary)]">
                                        {selectedExercise.name}
                                    </div>
                                    <div className="text-sm text-[var(--color-text-secondary)]">
                                        Cycle {cycleCount + 1} of {totalCycles}
                                    </div>
                                </div>

                                {/* Stop Button */}
                                <button
                                    onClick={stopExercise}
                                    className="px-8 py-3 bg-red-500/20 text-red-500 rounded-xl font-medium hover:bg-red-500/30 transition-colors"
                                >
                                    Stop Exercise
                                </button>
                            </div>
                        </>
                    )}

                    {/* Tips */}
                    <div className="p-3 bg-teal-500/10 rounded-xl border border-teal-500/20">
                        <div className="text-sm text-teal-600 dark:text-teal-400">
                            💡 <strong>Tip:</strong> Find a comfortable position and focus on your breath.
                            If you feel dizzy, stop and breathe normally.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
