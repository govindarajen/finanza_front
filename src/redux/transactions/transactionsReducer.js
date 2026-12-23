import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    transactions: [],
  },
  loading: false,
  error: null,
};

export const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    getAllTransactionsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllTransactionsSuccess: (state, action) => {
      state.value.transactions = action.payload;
      state.loading = false;
      state.error = null;
    },
    createTransactionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    createTransactionSuccess: (state, action) => {
      state.value.transactions.unshift(action.payload);
      state.loading = false;
      state.error = null;
    },
    updateTransactionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    updateTransactionSuccess: (state, action) => {
      const index = state.value.transactions.findIndex((tx) => tx._id === action.payload._id);
      if (index !== -1) state.value.transactions[index] = action.payload;
      state.loading = false;
      state.error = null;
    },
    deleteTransactionRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    deleteTransactionSuccess: (state, action) => {
      state.value.transactions = state.value.transactions.filter((tx) => tx._id !== action.payload);
      state.loading = false;
      state.error = null;
    },
    bulkDeleteTransactionsRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    bulkDeleteTransactionsSuccess: (state, action) => {
      const ids = new Set(action.payload || []);
      state.value.transactions = state.value.transactions.filter((tx) => !ids.has(tx._id));
      state.loading = false;
      state.error = null;
    },
    transactionsRequestFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllTransactionsRequest,
  getAllTransactionsSuccess,
  createTransactionRequest,
  createTransactionSuccess,
  updateTransactionRequest,
  updateTransactionSuccess,
  deleteTransactionRequest,
  deleteTransactionSuccess,
  bulkDeleteTransactionsRequest,
  bulkDeleteTransactionsSuccess,
  transactionsRequestFailure,
} = transactionsSlice.actions;

export default transactionsSlice.reducer;
