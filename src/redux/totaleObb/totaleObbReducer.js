import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    entries: [],
  },
  loading: false,
  saving: false,
  error: null,
};

export const totaleObbSlice = createSlice({
  name: 'totaleObb',
  initialState,
  reducers: {
    getAllTotaleObbRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllTotaleObbSuccess: (state, action) => {
      state.value.entries = action.payload;
      state.loading = false;
      state.error = null;
    },
    createTotaleObbRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    createTotaleObbSuccess: (state, action) => {
      state.value.entries.push(action.payload);
      state.saving = false;
      state.error = null;
    },
    updateTotaleObbRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateTotaleObbSuccess: (state, action) => {
      const index = state.value.entries.findIndex((entry) => entry._id === action.payload._id);
      if (index !== -1) state.value.entries[index] = action.payload;
      state.saving = false;
      state.error = null;
    },
    deleteTotaleObbRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    deleteTotaleObbSuccess: (state, action) => {
      state.value.entries = state.value.entries.filter((entry) => entry._id !== action.payload);
      state.saving = false;
      state.error = null;
    },
    bulkDeleteTotaleObbRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    bulkDeleteTotaleObbSuccess: (state, action) => {
      const ids = new Set(action.payload || []);
      state.value.entries = state.value.entries.filter((entry) => !ids.has(entry._id));
      state.saving = false;
      state.error = null;
    },
    totaleObbRequestFailure: (state, action) => {
      state.loading = false;
      state.saving = false;
      state.error = action.payload;
    },
    clearTotaleObbError: (state) => {
      state.error = null;
    },
  },
});

export const {
  getAllTotaleObbRequest,
  getAllTotaleObbSuccess,
  createTotaleObbRequest,
  createTotaleObbSuccess,
  updateTotaleObbRequest,
  updateTotaleObbSuccess,
  deleteTotaleObbRequest,
  deleteTotaleObbSuccess,
  bulkDeleteTotaleObbRequest,
  bulkDeleteTotaleObbSuccess,
  totaleObbRequestFailure,
  clearTotaleObbError,
} = totaleObbSlice.actions;

export default totaleObbSlice.reducer;
