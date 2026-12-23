import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    accounts: [],
  },
  loading: false,
  error: null,
};

export const accountsSlice = createSlice({
  name: 'accounts',
  initialState,
  reducers: {
    getAllAccountsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllAccountsSuccess: (state, action) => {
      state.value.accounts = action.payload;
      state.loading = false;
      state.error = null;
    },
    createAccountRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    createAccountSuccess: (state, action) => {
      state.value.accounts.push(action.payload);
      state.loading = false;
      state.error = null;
    },
    updateAccountRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    updateAccountSuccess: (state, action) => {
      const index = state.value.accounts.findIndex((account) => account._id === action.payload._id);
      if (index !== -1) state.value.accounts[index] = action.payload;
      state.loading = false;
      state.error = null;
    },
    deleteAccountRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    deleteAccountSuccess: (state, action) => {
      state.value.accounts = state.value.accounts.filter((account) => account._id !== action.payload);
      state.loading = false;
      state.error = null;
    },
    accountsRequestFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllAccountsRequest,
  getAllAccountsSuccess,
  createAccountRequest,
  createAccountSuccess,
  updateAccountRequest,
  updateAccountSuccess,
  deleteAccountRequest,
  deleteAccountSuccess,
  accountsRequestFailure,
} = accountsSlice.actions;

export default accountsSlice.reducer;
