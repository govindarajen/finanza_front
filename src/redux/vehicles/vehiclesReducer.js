import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    vehicles: [],
    refuels: [],
  },
  loading: false,
  saving: false,
  error: null,
};

export const vehiclesSlice = createSlice({
  name: 'vehicles',
  initialState,
  reducers: {
    getAllVehiclesRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllVehiclesSuccess: (state, action) => {
      state.value.vehicles = action.payload.vehicles || [];
      state.value.refuels = action.payload.refuels || [];
      state.loading = false;
      state.error = null;
    },
    createVehicleRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    createVehicleSuccess: (state, action) => {
      state.value.vehicles.push(action.payload);
      state.saving = false;
      state.error = null;
    },
    updateVehicleRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateVehicleSuccess: (state, action) => {
      const index = state.value.vehicles.findIndex((vehicle) => vehicle._id === action.payload._id);
      if (index !== -1) state.value.vehicles[index] = action.payload;
      state.saving = false;
      state.error = null;
    },
    deleteVehicleRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    deleteVehicleSuccess: (state, action) => {
      state.value.vehicles = state.value.vehicles.filter((vehicle) => vehicle._id !== action.payload);
      state.value.refuels = state.value.refuels.filter((refuel) => refuel.vehicleId !== action.payload);
      state.saving = false;
      state.error = null;
    },
    createRefuelRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    createRefuelSuccess: (state, action) => {
      state.value.refuels.push(action.payload);
      state.saving = false;
      state.error = null;
    },
    updateRefuelRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateRefuelSuccess: (state, action) => {
      const index = state.value.refuels.findIndex((refuel) => refuel._id === action.payload._id);
      if (index !== -1) state.value.refuels[index] = action.payload;
      state.saving = false;
      state.error = null;
    },
    deleteRefuelRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    deleteRefuelSuccess: (state, action) => {
      state.value.refuels = state.value.refuels.filter((refuel) => refuel._id !== action.payload);
      state.saving = false;
      state.error = null;
    },
    vehiclesRequestFailure: (state, action) => {
      state.loading = false;
      state.saving = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllVehiclesRequest,
  getAllVehiclesSuccess,
  createVehicleRequest,
  createVehicleSuccess,
  updateVehicleRequest,
  updateVehicleSuccess,
  deleteVehicleRequest,
  deleteVehicleSuccess,
  createRefuelRequest,
  createRefuelSuccess,
  updateRefuelRequest,
  updateRefuelSuccess,
  deleteRefuelRequest,
  deleteRefuelSuccess,
  vehiclesRequestFailure,
} = vehiclesSlice.actions;

export default vehiclesSlice.reducer;
