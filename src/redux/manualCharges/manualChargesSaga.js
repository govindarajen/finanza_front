import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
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
  manualChargesRequestFailure,
} from './manualChargesReducer';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';

function errorMessage(error, fallback) {
  return error.response?.data?.error || error.response?.data?.message || error.message || fallback;
}

function* getAllManualChargesSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/manual-charges/all');
    if (response.status === 200) {
      yield put(getAllManualChargesSuccess(response.data.manualCharges || []));
    } else {
      yield put(manualChargesRequestFailure('Failed to fetch manual charges'));
    }
  } catch (error) {
    yield put(manualChargesRequestFailure(errorMessage(error, 'Failed to fetch manual charges')));
  }
}

function* createManualChargeSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/manual-charges', action.payload);
    if (response.status === 201) {
      yield put(createManualChargeSuccess(response.data.manualCharge));
    } else {
      yield put(manualChargesRequestFailure('Failed to create manual charge'));
    }
  } catch (error) {
    yield put(manualChargesRequestFailure(errorMessage(error, 'Failed to create manual charge')));
  }
}

function* updateManualChargeSaga(action) {
  try {
    const { chargeId, chargeData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/manual-charges/${chargeId}`, chargeData);
    if (response.status === 200) {
      yield put(updateManualChargeSuccess(response.data.manualCharge));
    } else {
      yield put(manualChargesRequestFailure('Failed to update manual charge'));
    }
  } catch (error) {
    yield put(manualChargesRequestFailure(errorMessage(error, 'Failed to update manual charge')));
  }
}

function* deleteManualChargeSaga(action) {
  try {
    const chargeId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/manual-charges/${chargeId}`);
    if (response.status === 200) {
      yield put(deleteManualChargeSuccess(chargeId));
    } else {
      yield put(manualChargesRequestFailure('Failed to delete manual charge'));
    }
  } catch (error) {
    yield put(manualChargesRequestFailure(errorMessage(error, 'Failed to delete manual charge')));
  }
}

function* generateManualChargeSaga(action) {
  try {
    const { chargeId, date } = action.payload;
    const response = yield call([apiClient, apiClient.post], `/manual-charges/${chargeId}/generate`, { date });
    if (response.status === 201) {
      yield put(generateManualChargeSuccess(response.data.transaction));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(manualChargesRequestFailure('Failed to generate manual charge'));
    }
  } catch (error) {
    yield put(manualChargesRequestFailure(errorMessage(error, 'Failed to generate manual charge')));
  }
}

export default function* manualChargesSaga() {
  yield takeLatest(getAllManualChargesRequest.type, getAllManualChargesSaga);
  yield takeLatest(createManualChargeRequest.type, createManualChargeSaga);
  yield takeLatest(updateManualChargeRequest.type, updateManualChargeSaga);
  yield takeLatest(deleteManualChargeRequest.type, deleteManualChargeSaga);
  yield takeLatest(generateManualChargeRequest.type, generateManualChargeSaga);
}
