import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    manualCharges: [],
  },
  loading: false,
  saving: false,
  generatingId: null,
  error: null,
  lastGenerated: null,
};

export const manualChargesSlice = createSlice({
  name: 'manualCharges',
  initialState,
  reducers: {
    getAllManualChargesRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllManualChargesSuccess: (state, action) => {
      state.value.manualCharges = action.payload;
      state.loading = false;
      state.error = null;
    },
    createManualChargeRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    createManualChargeSuccess: (state, action) => {
      state.value.manualCharges.push(action.payload);
      state.saving = false;
      state.error = null;
    },
    updateManualChargeRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateManualChargeSuccess: (state, action) => {
      const index = state.value.manualCharges.findIndex((charge) => charge._id === action.payload._id);
      if (index !== -1) state.value.manualCharges[index] = action.payload;
      state.saving = false;
      state.error = null;
    },
    deleteManualChargeRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    deleteManualChargeSuccess: (state, action) => {
      state.value.manualCharges = state.value.manualCharges.filter((charge) => charge._id !== action.payload);
      state.saving = false;
      state.error = null;
    },
    generateManualChargeRequest: (state, action) => {
      state.generatingId = action.payload?.chargeId || null;
      state.error = null;
    },
    generateManualChargeSuccess: (state, action) => {
      state.generatingId = null;
      state.lastGenerated = action.payload;
      state.error = null;
    },
    clearManualChargeGenerated: (state) => {
      state.lastGenerated = null;
    },
    clearManualChargesError: (state) => {
      state.error = null;
    },
    manualChargesRequestFailure: (state, action) => {
      state.loading = false;
      state.saving = false;
      state.generatingId = null;
      state.error = action.payload;
    },
  },
});

export const {
  getAllManualChargesRequest,
  getAllManualChargesSuccess,
  createManualChargeRequest,
  createManualChargeSuccess,
  updateManualChargeRequest,
  updateManualChargeSuccess,
  deleteManualChargeRequest,
  deleteManualChargeSuccess,
  generateManualChargeRequest,
  generateManualChargeSuccess,
  clearManualChargeGenerated,
  clearManualChargesError,
  manualChargesRequestFailure,
} = manualChargesSlice.actions;

export default manualChargesSlice.reducer;
