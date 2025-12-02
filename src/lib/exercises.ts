// Exercise Library Data

export interface Exercise {
  id: string;
  name: string;
  category: 'cardio' | 'strength' | 'office';
  description: string;
  duration: string; // Display duration
  durationMinutes: number; // For timer (in minutes)
  reps?: string;
  gifUrl: string;
  benefits: string[];
  safetyNotes: string;
}

export const exercises: Exercise[] = [
  {
    id: 'walking',
    name: 'Walking',
    category: 'cardio',
    description: 'Brisk walking for fat burning without bulk. Start with 20-30 minutes daily.',
    duration: '20-30 min',
    durationMinutes: 25,
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExNjh5aXgzbWxvdGtlcHQ2MWY0ZHRqdzg5Y2JvYmVsbnA1Y2Z4ZWs4OCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0HlHFRbmaZtBRhXG/giphy.gif',
    benefits: ['Burns calories', 'Tones legs', 'Low impact', 'Reduces thigh fat'],
    safetyNotes: 'Wear comfortable shoes. Stay hydrated.',
  },
  {
    id: 'jogging',
    name: 'Jogging',
    category: 'cardio',
    description: 'Light jogging or slow running. Great for overall fat loss.',
    duration: '15-20 min',
    durationMinutes: 17,
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExM2V5ZDZkYzR6MXVtdGNmZDFqNDF4YnhxY2JvZTFrZjdwZjg2OTBjdSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/Lp3u7Y6F0LtjLlP5mr/giphy.gif',
    benefits: ['High calorie burn', 'Cardiovascular health', 'Leg toning'],
    safetyNotes: 'Start slow. Gradually increase pace and duration.',
  },
  {
    id: 'skipping',
    name: 'Skipping Rope',
    category: 'cardio',
    description: 'Jump rope for intense cardio and leg toning. Very effective for fat loss.',
    duration: '10-15 min',
    durationMinutes: 12,
    reps: '3 sets',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExcWNqaG0ya2s2eGx5OG5reGVjaHhyMmRlNGd6dDZsbnE0MHh2b2s3bSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/xT0xeLSIBSkoGMXhfi/giphy.gif',
    benefits: ['Full body workout', 'Coordination', 'Calf toning', 'Fat burning'],
    safetyNotes: 'Land softly. Take breaks between sets.',
  },
  {
    id: 'stairs',
    name: 'Stair Climbing',
    category: 'cardio',
    description: 'Climb stairs for targeted leg workout. Can be done at home or office.',
    duration: '10-15 min',
    durationMinutes: 12,
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExM2J6OTdpcjZsMzh4eGxqZmRqeTI0ZDhzODh1YmZrb3RzY3N4YXpkdyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0Iyoy00MYEbZCo9O/giphy.gif',
    benefits: ['Tones legs', 'Burns calories', 'Strengthens glutes', 'Improves stamina'],
    safetyNotes: 'Use handrail if needed. Go at your own pace.',
  },
  {
    id: 'cycling',
    name: 'Cycling',
    category: 'cardio',
    description: 'Stationary or outdoor cycling. Excellent low-impact cardio.',
    duration: '20-30 min',
    durationMinutes: 25,
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExcmRneGUzOTJ4N2l6M2Z5bmRsbjN3OGE5ZzM0OHE3M2Jka2p2MWtzbyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3oriO7A7bt1wsEP4cw/giphy.gif',
    benefits: ['Low impact', 'Leg toning', 'Cardio health', 'Joint-friendly'],
    safetyNotes: 'Adjust seat properly. Maintain good posture.',
  },
  {
    id: 'planks',
    name: 'Planks',
    category: 'strength',
    description: 'Hold plank position for core strength. Essential for overall stability.',
    duration: '30-60 sec',
    durationMinutes: 1,
    reps: '3 sets',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExNnF3c2swY3RhcWxqdm5obTRsbGtqajN2dmNqaGhzNG5tc2Z5bGViZCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/UQPXwv9RJ7encjWVQZ/giphy.gif',
    benefits: ['Core strength', 'Posture', 'Stability', 'Full body engagement'],
    safetyNotes: 'Keep back straight. Don\'t hold breath.',
  },
  {
    id: 'mountain-climbers',
    name: 'Mountain Climbers',
    category: 'strength',
    description: 'Dynamic movement for cardio and core. Great fat burner.',
    duration: '30-45 sec',
    durationMinutes: 1,
    reps: '3 sets',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExcGlwZjJjZHl6dDkxOGNzZTdvODZ6NmxmN3BnemE3ODZycXhubjZkbSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/28aDPrLB9XyPwZX2x3/giphy.gif',
    benefits: ['Full body', 'Core strength', 'Cardio', 'Coordination'],
    safetyNotes: 'Engage core. Keep hips level.',
  },
  {
    id: 'bodyweight-squats',
    name: 'Bodyweight Squats',
    category: 'strength',
    description: 'Light squats with body weight only. Focus on high reps, no weights.',
    duration: '1-2 min',
    durationMinutes: 2,
    reps: '20-30 reps x 3 sets',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3J0c2k1OXNybnpvOWI1eTFhOGllN3VqZzBsamhtY2x5aXQ0aWVnOCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/1qfDmQQGIDIGNAdoZO/giphy.gif',
    benefits: ['Leg toning', 'Glute activation', 'Functional strength'],
    safetyNotes: 'Keep knees behind toes. No added weight.',
  },
  {
    id: 'lunges',
    name: 'Walking Lunges',
    category: 'strength',
    description: 'Forward lunges for leg toning. Slow and controlled movements.',
    duration: '2-3 min',
    durationMinutes: 3,
    reps: '15 reps each leg x 2 sets',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExaG96ODJlM21xMGgxM3U1eGFsMGxpaXdhdDR4aWd1b2Zxd3Q2N2JpaiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l3q2XhfQ8oCkm1Ts4/giphy.gif',
    benefits: ['Leg definition', 'Balance', 'Glute toning', 'Hip flexibility'],
    safetyNotes: 'Control descent. Keep torso upright.',
  },
  {
    id: 'desk-stretch',
    name: 'Desk Stretches',
    category: 'office',
    description: 'Simple stretches you can do at your desk without drawing attention.',
    duration: '2-3 min',
    durationMinutes: 2,
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExOW5vaWZvNmM0MWt2bWo5ZGY4NHFnZXlkbGphcjBsdGUzMmJsZjg2MSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKF1fSIs1R19B8k/giphy.gif',
    benefits: ['Reduces stiffness', 'Improves circulation', 'Boosts focus'],
    safetyNotes: 'Hold each stretch for 15-30 seconds.',
  },
  {
    id: 'chair-sit-stand',
    name: 'Chair Sit-to-Stand',
    category: 'office',
    description: 'Stand up and sit down from your chair throughout the day.',
    duration: '1 min',
    durationMinutes: 1,
    reps: 'Every 20 minutes',
    gifUrl: 'https://i.giphy.com/media/v1.Y2lkPTc5MGI3NjExNWJqaGdyaG4yNmdzNG9qeXBzN2o2cWQxN2RqaDJqcmI5M2o1NG5sZCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/26u43hL1oD0b2MMMM/giphy.gif',
    benefits: ['Breaks sitting time', 'Activates legs', 'Improves circulation'],
    safetyNotes: 'Use chair for support if needed.',
  },
];

export const officeMovementTips = [
  {
    id: 'rule-20-2',
    title: '20-2 Rule',
    description: 'Stand or move for 2 minutes every 20 minutes of sitting',
    icon: 'Clock',
  },
  {
    id: 'micro-stands',
    title: 'Micro-Stands',
    description: 'Stand during phone calls, reading emails, or thinking',
    icon: 'Phone',
  },
  {
    id: 'posture',
    title: 'Better Posture',
    description: 'Sit with back straight, feet flat, shoulders relaxed',
    icon: 'User',
  },
  {
    id: 'under-desk',
    title: 'Under-Desk Movements',
    description: 'Ankle circles, leg lifts, toe taps while working',
    icon: 'Activity',
  },
  {
    id: 'sneaky-moves',
    title: 'Sneaky Movement Hacks',
    description: 'Park farther, take stairs, walk during breaks',
    icon: 'TrendingUp',
  },
  {
    id: 'after-work',
    title: 'After-Work Stretches',
    description: '10-minute full body stretch routine when you get home',
    icon: 'Home',
  },
];

export const exercisesToAvoid = [
  'Heavy squats with weights',
  'Deadlifts with heavy loads',
  'Weighted glute exercises',
  'Hip thrusts with heavy weights',
  'Leg press with maximum weight',
  'Bulgarian split squats with weights',
];
