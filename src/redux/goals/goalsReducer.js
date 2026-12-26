import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    goals: [],
  },
  loading: false,
  saving: false,
  error: null,
};

export const goalsSlice = createSlice({
  name: 'goals',
  initialState,
  reducers: {
    getAllGoalsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllGoalsSuccess: (state, action) => {
      state.value.goals = action.payload;
      state.loading = false;
      state.error = null;
    },
    createGoalRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    createGoalSuccess: (state, action) => {
      state.value.goals.push(action.payload);
      state.saving = false;
      state.error = null;
    },
    updateGoalRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateGoalSuccess: (state, action) => {
      const index = state.value.goals.findIndex((goal) => goal._id === action.payload._id);
      if (index !== -1) state.value.goals[index] = action.payload;
      state.saving = false;
      state.error = null;
    },
    deleteGoalRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    deleteGoalSuccess: (state, action) => {
      state.value.goals = state.value.goals.filter((goal) => goal._id !== action.payload);
      state.saving = false;
      state.error = null;
    },
    goalsRequestFailure: (state, action) => {
      state.loading = false;
      state.saving = false;
      state.error = action.payload;
    },
    clearGoalsError: (state) => {
      state.error = null;
    },
  },
});

export const {
  getAllGoalsRequest,
  getAllGoalsSuccess,
  createGoalRequest,
  createGoalSuccess,
  updateGoalRequest,
  updateGoalSuccess,
  deleteGoalRequest,
  deleteGoalSuccess,
  goalsRequestFailure,
  clearGoalsError,
} = goalsSlice.actions;

export default goalsSlice.reducer;
