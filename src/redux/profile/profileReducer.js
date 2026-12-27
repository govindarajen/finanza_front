import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    profile: {
      currency: 'EUR',
      monthlyObjective: 0,
      salaryDay: 1,
    },
  },
  loading: false,
  saving: false,
  error: null,
  lastSavedAt: null,
};

export const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    getProfileRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getProfileSuccess: (state, action) => {
      state.value.profile = { ...state.value.profile, ...action.payload };
      state.loading = false;
      state.error = null;
    },
    updateProfileRequest: (state) => {
      state.saving = true;
      state.error = null;
    },
    updateProfileSuccess: (state, action) => {
      state.value.profile = { ...state.value.profile, ...action.payload };
      state.saving = false;
      state.error = null;
      state.lastSavedAt = Date.now();
    },
    profileRequestFailure: (state, action) => {
      state.loading = false;
      state.saving = false;
      state.error = action.payload;
    },
    clearProfileSaved: (state) => {
      state.lastSavedAt = null;
    },
  },
});

export const {
  getProfileRequest,
  getProfileSuccess,
  updateProfileRequest,
  updateProfileSuccess,
  profileRequestFailure,
  clearProfileSaved,
} = profileSlice.actions;

export default profileSlice.reducer;
