import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllRecurringRequest,
  getAllRecurringSuccess,
  createRecurringRequest,
  createRecurringSuccess,
  updateRecurringRequest,
  updateRecurringSuccess,
  deleteRecurringRequest,
  deleteRecurringSuccess,
  applyRecurringRequest,
  applyRecurringSuccess,
  applyRecurringRuleRequest,
  applyRecurringRuleSuccess,
  autoApplyRecurringRequest,
  autoApplyRecurringSuccess,
  recurringRequestFailure,
} from './recurringReducer';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';

function* getAllRecurringSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/recurring/all');
    if (response.status === 200) {
      yield put(getAllRecurringSuccess(response.data.recurring || []));
    } else {
      yield put(recurringRequestFailure('Failed to fetch recurring rules'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch recurring rules'));
  }
}

function* createRecurringSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/recurring', action.payload);
    if (response.status === 201) {
      yield put(createRecurringSuccess(response.data.recurring));
    } else {
      yield put(recurringRequestFailure('Failed to create recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to create recurring rule'));
  }
}

function* updateRecurringSaga(action) {
  try {
    const { recurringId, recurringData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/recurring/${recurringId}`, recurringData);
    if (response.status === 200) {
      yield put(updateRecurringSuccess(response.data.recurring));
    } else {
      yield put(recurringRequestFailure('Failed to update recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to update recurring rule'));
  }
}

function* deleteRecurringSaga(action) {
  try {
    const recurringId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/recurring/${recurringId}`);
    if (response.status === 200) {
      yield put(deleteRecurringSuccess(recurringId));
    } else {
      yield put(recurringRequestFailure('Failed to delete recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to delete recurring rule'));
  }
}

function* applyRecurringSaga(action) {
  try {
    const response = yield call(
      [apiClient, apiClient.post],
      '/recurring/apply',
      { month: action.payload.month, startDay: action.payload.startDay }
    );
    if (response.status === 200) {
      yield put(applyRecurringSuccess(response.data.created || 0));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(recurringRequestFailure('Failed to apply recurring rules'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to apply recurring rules'));
  }
}

function* applyRecurringRuleSaga(action) {
  try {
    const {
      ruleId, month, force, useToday, today, startDay,
    } = action.payload;
    const response = yield call(
      [apiClient, apiClient.post],
      `/recurring/${ruleId}/apply`,
      {
        month,
        force: force === true,
        useToday: force === true && useToday === true,
        today,
        startDay,
      }
    );
    if (response.status === 200) {
      yield put(applyRecurringRuleSuccess({
        created: response.data.created || 0,
        ruleId: response.data.ruleId || ruleId,
        force: force === true,
      }));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(recurringRequestFailure('Failed to apply recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to apply recurring rule'));
  }
}

function* autoApplyRecurringSaga(action) {
  try {
    const response = yield call(
      [apiClient, apiClient.post],
      '/recurring/auto-apply',
      { today: action.payload?.today }
    );
    if (response.status === 200) {
      const created = response.data.created || 0;
      yield put(autoApplyRecurringSuccess({ created }));
      if (created > 0) {
        yield put(getAllTransactionsRequest());
      }
    }
  } catch {
    // Silent failure: automatic generation must never block app usage.
  }
}

export default function* recurringSaga() {
  yield takeLatest(getAllRecurringRequest.type, getAllRecurringSaga);
  yield takeLatest(createRecurringRequest.type, createRecurringSaga);
  yield takeLatest(updateRecurringRequest.type, updateRecurringSaga);
  yield takeLatest(deleteRecurringRequest.type, deleteRecurringSaga);
  yield takeLatest(applyRecurringRequest.type, applyRecurringSaga);
  yield takeLatest(applyRecurringRuleRequest.type, applyRecurringRuleSaga);
  yield takeLatest(autoApplyRecurringRequest.type, autoApplyRecurringSaga);
}
