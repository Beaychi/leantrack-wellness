// 7-Day Nigerian Diet Plan Data

export interface Meal {
  id: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  description: string;
  time: string;
}

export interface DayPlan {
  day: number;
  meals: Meal[];
  waterIntake: string;
  notes: string;
}

export const dietPlan: DayPlan[] = [
  {
    day: 1,
    meals: [
      {
        id: 'd1-breakfast',
        type: 'breakfast',
        name: 'Oatmeal with Fruits',
        description: 'A bowl of oatmeal topped with banana slices, berries, and a drizzle of honey',
        time: '08:00',
      },
      {
        id: 'd1-lunch',
        type: 'lunch',
        name: 'Grilled Fish with Vegetable Salad',
        description: 'Grilled tilapia or mackerel with mixed greens, tomatoes, cucumber, and olive oil dressing',
        time: '13:00',
      },
      {
        id: 'd1-snack',
        type: 'snack',
        name: 'Coconut Chunks',
        description: 'Fresh coconut pieces for healthy fats',
        time: '16:00',
      },
      {
        id: 'd1-dinner',
        type: 'dinner',
        name: 'Vegetable Soup with Wheat',
        description: 'Nigerian vegetable soup (Efo riro) with wheat swallow (moderate portion)',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Start your journey strong! Focus on portion control.',
  },
  {
    day: 2,
    meals: [
      {
        id: 'd2-breakfast',
        type: 'breakfast',
        name: 'Boiled Yam with Eggs',
        description: 'Small portion of boiled yam with scrambled or boiled eggs',
        time: '08:00',
      },
      {
        id: 'd2-lunch',
        type: 'lunch',
        name: 'Beans Porridge',
        description: 'Nigerian beans porridge with vegetables and minimal palm oil',
        time: '13:00',
      },
      {
        id: 'd2-snack',
        type: 'snack',
        name: 'Garden Egg with Groundnut',
        description: 'Fresh garden eggs with roasted groundnut paste',
        time: '16:00',
      },
      {
        id: 'd2-dinner',
        type: 'dinner',
        name: 'Pepper Soup with Fish',
        description: 'Light Nigerian pepper soup with catfish or tilapia',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Great protein day! Stay hydrated.',
  },
  {
    day: 3,
    meals: [
      {
        id: 'd3-breakfast',
        type: 'breakfast',
        name: 'Moi Moi',
        description: 'Steamed bean pudding with vegetables',
        time: '08:00',
      },
      {
        id: 'd3-lunch',
        type: 'lunch',
        name: 'Jollof Rice (Brown) with Grilled Chicken',
        description: 'Brown rice jollof with skinless grilled chicken breast and side salad',
        time: '13:00',
      },
      {
        id: 'd3-snack',
        type: 'snack',
        name: 'Carrots and Cucumber',
        description: 'Fresh cut vegetables for snacking',
        time: '16:00',
      },
      {
        id: 'd3-dinner',
        type: 'dinner',
        name: 'Okro Soup with Wheat',
        description: 'Fresh okra soup with small portion of wheat',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Midweek energy boost! Keep moving.',
  },
  {
    day: 4,
    meals: [
      {
        id: 'd4-breakfast',
        type: 'breakfast',
        name: 'Plantain Porridge',
        description: 'Unripe plantain porridge with vegetables and minimal oil',
        time: '08:00',
      },
      {
        id: 'd4-lunch',
        type: 'lunch',
        name: 'Grilled Turkey with Mixed Vegetables',
        description: 'Grilled turkey breast with steamed vegetables',
        time: '13:00',
      },
      {
        id: 'd4-snack',
        type: 'snack',
        name: 'Tiger Nuts',
        description: 'Handful of tiger nuts for healthy snacking',
        time: '16:00',
      },
      {
        id: 'd4-dinner',
        type: 'dinner',
        name: 'Bitterleaf Soup with Wheat',
        description: 'Nigerian bitterleaf soup with moderate wheat portion',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'You\'re doing amazing! Keep the momentum.',
  },
  {
    day: 5,
    meals: [
      {
        id: 'd5-breakfast',
        type: 'breakfast',
        name: 'Akamu with Moi Moi',
        description: 'Nigerian pap (akamu) with steamed moi moi',
        time: '08:00',
      },
      {
        id: 'd5-lunch',
        type: 'lunch',
        name: 'Ofada Rice with Grilled Fish',
        description: 'Local ofada rice (moderate portion) with grilled fish and vegetable sauce',
        time: '13:00',
      },
      {
        id: 'd5-snack',
        type: 'snack',
        name: 'Watermelon',
        description: 'Fresh watermelon slices',
        time: '16:00',
      },
      {
        id: 'd5-dinner',
        type: 'dinner',
        name: 'Egusi Soup with Wheat',
        description: 'Nigerian egusi soup with wheat swallow',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Almost there! Stay consistent.',
  },
  {
    day: 6,
    meals: [
      {
        id: 'd6-breakfast',
        type: 'breakfast',
        name: 'Whole Grain Bread with Avocado',
        description: 'Whole grain bread slices with mashed avocado and boiled eggs',
        time: '08:00',
      },
      {
        id: 'd6-lunch',
        type: 'lunch',
        name: 'White Soup with Wheat',
        description: 'Nigerian white soup (Ofe Nsala) with moderate wheat',
        time: '13:00',
      },
      {
        id: 'd6-snack',
        type: 'snack',
        name: 'Groundnuts',
        description: 'Roasted groundnuts (small portion)',
        time: '16:00',
      },
      {
        id: 'd6-dinner',
        type: 'dinner',
        name: 'Vegetable Stir-fry with Plantain',
        description: 'Mixed vegetable stir-fry with small portion of boiled plantain',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Weekend vibes! Stay disciplined.',
  },
  {
    day: 7,
    meals: [
      {
        id: 'd7-breakfast',
        type: 'breakfast',
        name: 'Smoothie Bowl',
        description: 'Banana, spinach, and yogurt smoothie bowl topped with nuts',
        time: '08:00',
      },
      {
        id: 'd7-lunch',
        type: 'lunch',
        name: 'Efo Riro with Wheat',
        description: 'Nigerian spinach stew (Efo riro) with wheat swallow',
        time: '13:00',
      },
      {
        id: 'd7-snack',
        type: 'snack',
        name: 'Fruit Salad',
        description: 'Mixed fruit salad with pineapple, orange, and apple',
        time: '16:00',
      },
      {
        id: 'd7-dinner',
        type: 'dinner',
        name: 'Grilled Chicken with Salad',
        description: 'Grilled chicken breast with large mixed vegetable salad',
        time: '19:00',
      },
    ],
    waterIntake: '2-3 liters',
    notes: 'Week complete! Ready to restart the cycle.',
  },
];

export const getDayPlan = (dayNumber: number): DayPlan => {
  return dietPlan.find(d => d.day === dayNumber) || dietPlan[0];
};

export const getTodaysMeals = (dayNumber: number): Meal[] => {
  return getDayPlan(dayNumber).meals;
};
