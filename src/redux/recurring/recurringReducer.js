import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    recurring: [],
  },
  loading: false,
  applying: false,
  error: null,
  lastApplied: null,
};

export const recurringSlice = createSlice({
  name: 'recurring',
  initialState,
  reducers: {
    getAllRecurringRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllRecurringSuccess: (state, action) => {
      state.value.recurring = action.payload;
      state.loading = false;
      state.error = null;
    },
    createRecurringRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    createRecurringSuccess: (state, action) => {
      state.value.recurring.push(action.payload);
      state.loading = false;
      state.error = null;
    },
    updateRecurringRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    updateRecurringSuccess: (state, action) => {
      const index = state.value.recurring.findIndex((rule) => rule._id === action.payload._id);
      if (index !== -1) state.value.recurring[index] = action.payload;
      state.loading = false;
      state.error = null;
    },
    deleteRecurringRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    deleteRecurringSuccess: (state, action) => {
      state.value.recurring = state.value.recurring.filter((rule) => rule._id !== action.payload);
      state.loading = false;
      state.error = null;
    },
    applyRecurringRequest: (state) => {
      state.applying = true;
      state.error = null;
    },
    applyRecurringSuccess: (state, action) => {
      state.applying = false;
      state.lastApplied = { created: action.payload, at: Date.now() };
      state.error = null;
    },
    clearRecurringApplied: (state) => {
      state.lastApplied = null;
    },
    recurringRequestFailure: (state, action) => {
      state.loading = false;
      state.applying = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllRecurringRequest,
  getAllRecurringSuccess,
  createRecurringRequest,
  createRecurringSuccess,
  updateRecurringRequest,
  updateRecurringSuccess,
  deleteRecurringRequest,
  deleteRecurringSuccess,
  applyRecurringRequest,
  applyRecurringSuccess,
  clearRecurringApplied,
  recurringRequestFailure,
} = recurringSlice.actions;

export default recurringSlice.reducer;
