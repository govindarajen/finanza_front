import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    users: null,
    groups: [],
  },
  loading: false,
  error: null,
  lastCreatedAt: null,
  lastUpdatedAt: null,
  lastReset: null,
  lastDeletedAt: null,
};

export const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    // --- users list ---
    getUsersRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getUsersSuccess: (state, action) => {
      state.loading = false;
      state.value.users = action.payload;
    },
    getUsersFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // --- groups list ---
    getGroupsRequest: (state) => {
      state.error = null;
    },
    getGroupsSuccess: (state, action) => {
      state.value.groups = action.payload;
    },
    getGroupsFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- create user ---
    createUserRequest: (state) => {
      state.error = null;
    },
    createUserSuccess: (state) => {
      state.error = null;
      state.lastCreatedAt = Date.now();
    },
    createUserFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- ban / unban ---
    toggleBanRequest: (state) => {
      state.error = null;
    },
    toggleBanFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- change user group / rights ---
    updateUserGroupRequest: (state) => {
      state.error = null;
    },
    updateUserGroupFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- edit user (name, username, email, profession, group) ---
    updateAdminUserRequest: (state) => {
      state.error = null;
    },
    updateAdminUserSuccess: (state) => {
      state.error = null;
      state.lastUpdatedAt = Date.now();
    },
    updateAdminUserFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- delete user ---
    deleteUserRequest: (state) => {
      state.error = null;
    },
    deleteUserSuccess: (state) => {
      state.error = null;
      state.lastDeletedAt = Date.now();
    },
    deleteUserFailure: (state, action) => {
      state.error = action.payload;
    },

    // --- reset password by email ---
    resetPasswordEmailRequest: (state) => {
      state.error = null;
      state.lastReset = null;
    },
    resetPasswordEmailSuccess: (state, action) => {
      state.error = null;
      state.lastReset = action.payload;
    },
    resetPasswordEmailFailure: (state, action) => {
      state.error = action.payload;
    },

    clearAdminError: (state) => {
      state.error = null;
    },
    clearAdminCreated: (state) => {
      state.lastCreatedAt = null;
    },
    clearAdminUpdated: (state) => {
      state.lastUpdatedAt = null;
    },
    clearAdminReset: (state) => {
      state.lastReset = null;
    },
    clearAdminDeleted: (state) => {
      state.lastDeletedAt = null;
    },
  },
});

export const {
  getUsersRequest, getUsersSuccess, getUsersFailure,
  getGroupsRequest, getGroupsSuccess, getGroupsFailure,
  createUserRequest, createUserSuccess, createUserFailure,
  toggleBanRequest, toggleBanFailure,
  updateUserGroupRequest, updateUserGroupFailure,
  updateAdminUserRequest, updateAdminUserSuccess, updateAdminUserFailure,
  deleteUserRequest, deleteUserSuccess, deleteUserFailure,
  resetPasswordEmailRequest, resetPasswordEmailSuccess, resetPasswordEmailFailure,
  clearAdminError, clearAdminCreated, clearAdminUpdated, clearAdminReset, clearAdminDeleted,
} = adminSlice.actions;

export default adminSlice.reducer;
