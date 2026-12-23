import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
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
} from './transactionsReducer';

function* getAllTransactionsSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/transactions/all');
    if (response.status === 200) {
      yield put(getAllTransactionsSuccess(response.data.transactions || []));
    } else {
      yield put(transactionsRequestFailure('Failed to fetch transactions'));
    }
  } catch (error) {
    yield put(transactionsRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch transactions'));
  }
}

function* createTransactionSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/transactions', action.payload);
    if (response.status === 201) {
      yield put(createTransactionSuccess(response.data.transaction));
    } else {
      yield put(transactionsRequestFailure('Failed to create transaction'));
    }
  } catch (error) {
    yield put(transactionsRequestFailure(error.response?.data?.error || error.message || 'Failed to create transaction'));
  }
}

function* updateTransactionSaga(action) {
  try {
    const { transactionId, transactionData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/transactions/${transactionId}`, transactionData);
    if (response.status === 200) {
      yield put(updateTransactionSuccess(response.data.transaction));
    } else {
      yield put(transactionsRequestFailure('Failed to update transaction'));
    }
  } catch (error) {
    yield put(transactionsRequestFailure(error.response?.data?.error || error.message || 'Failed to update transaction'));
  }
}

function* deleteTransactionSaga(action) {
  try {
    const transactionId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/transactions/${transactionId}`);
    if (response.status === 200) {
      yield put(deleteTransactionSuccess(transactionId));
    } else {
      yield put(transactionsRequestFailure('Failed to delete transaction'));
    }
  } catch (error) {
    yield put(transactionsRequestFailure(error.response?.data?.error || error.message || 'Failed to delete transaction'));
  }
}

function* bulkDeleteTransactionsSaga(action) {
  try {
    const ids = action.payload || [];
    const response = yield call([apiClient, apiClient.post], '/transactions/bulk-delete', { ids });
    if (response.status === 200) {
      yield put(bulkDeleteTransactionsSuccess(response.data.deletedIds || ids));
    } else {
      yield put(transactionsRequestFailure('Failed to delete transactions'));
    }
  } catch (error) {
    yield put(transactionsRequestFailure(error.response?.data?.error || error.message || 'Failed to delete transactions'));
  }
}

export default function* transactionsSaga() {
  yield takeLatest(getAllTransactionsRequest.type, getAllTransactionsSaga);
  yield takeLatest(createTransactionRequest.type, createTransactionSaga);
  yield takeLatest(updateTransactionRequest.type, updateTransactionSaga);
  yield takeLatest(deleteTransactionRequest.type, deleteTransactionSaga);
  yield takeLatest(bulkDeleteTransactionsRequest.type, bulkDeleteTransactionsSaga);
}
