import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    entries: [],
  },
  loading: false,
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
    totaleObbRequestFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllTotaleObbRequest,
  getAllTotaleObbSuccess,
  totaleObbRequestFailure,
} = totaleObbSlice.actions;

export default totaleObbSlice.reducer;
