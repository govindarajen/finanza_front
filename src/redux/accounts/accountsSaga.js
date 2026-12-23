import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllAccountsRequest,
  getAllAccountsSuccess,
  createAccountRequest,
  createAccountSuccess,
  updateAccountRequest,
  updateAccountSuccess,
  deleteAccountRequest,
  deleteAccountSuccess,
  accountsRequestFailure,
} from './accountsReducer';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';
import { getAllRecurringRequest } from '../recurring/recurringReducer';

function* getAllAccountsSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/accounts/all');
    if (response.status === 200) {
      yield put(getAllAccountsSuccess(response.data.accounts || []));
    } else {
      yield put(accountsRequestFailure('Failed to fetch accounts'));
    }
  } catch (error) {
    yield put(accountsRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch accounts'));
  }
}

function* createAccountSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/accounts', action.payload);
    if (response.status === 201) {
      yield put(createAccountSuccess(response.data.account));
    } else {
      yield put(accountsRequestFailure('Failed to create account'));
    }
  } catch (error) {
    yield put(accountsRequestFailure(error.response?.data?.error || error.message || 'Failed to create account'));
  }
}

function* updateAccountSaga(action) {
  try {
    const { accountId, accountData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/accounts/${accountId}`, accountData);
    if (response.status === 200) {
      yield put(updateAccountSuccess(response.data.account));
    } else {
      yield put(accountsRequestFailure('Failed to update account'));
    }
  } catch (error) {
    yield put(accountsRequestFailure(error.response?.data?.error || error.message || 'Failed to update account'));
  }
}

function* deleteAccountSaga(action) {
  try {
    const accountId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/accounts/${accountId}`);
    if (response.status === 200) {
      yield put(deleteAccountSuccess(accountId));
      // The backend also removed linked transactions and recurring rules.
      yield put(getAllTransactionsRequest());
      yield put(getAllRecurringRequest());
    } else {
      yield put(accountsRequestFailure('Failed to delete account'));
    }
  } catch (error) {
    yield put(accountsRequestFailure(error.response?.data?.error || error.message || 'Failed to delete account'));
  }
}

export default function* accountsSaga() {
  yield takeLatest(getAllAccountsRequest.type, getAllAccountsSaga);
  yield takeLatest(createAccountRequest.type, createAccountSaga);
  yield takeLatest(updateAccountRequest.type, updateAccountSaga);
  yield takeLatest(deleteAccountRequest.type, deleteAccountSaga);
}
