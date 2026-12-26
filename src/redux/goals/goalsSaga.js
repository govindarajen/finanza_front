import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllGoalsRequest,
  getAllGoalsSuccess,
  createGoalRequest,
  createGoalSuccess,
  updateGoalRequest,
  updateGoalSuccess,
  deleteGoalRequest,
  deleteGoalSuccess,
  goalsRequestFailure,
} from './goalsReducer';

function errorMessage(error, fallback) {
  return error.response?.data?.error || error.response?.data?.message || error.message || fallback;
}

function* getAllGoalsSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/goals/all');
    if (response.status === 200) {
      yield put(getAllGoalsSuccess(response.data.goals || []));
    } else {
      yield put(goalsRequestFailure('Failed to fetch goals'));
    }
  } catch (error) {
    yield put(goalsRequestFailure(errorMessage(error, 'Failed to fetch goals')));
  }
}

function* createGoalSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/goals', action.payload);
    if (response.status === 201) {
      yield put(createGoalSuccess(response.data.goal));
    } else {
      yield put(goalsRequestFailure('Failed to create goal'));
    }
  } catch (error) {
    yield put(goalsRequestFailure(errorMessage(error, 'Failed to create goal')));
  }
}

function* updateGoalSaga(action) {
  try {
    const { goalId, goalData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/goals/${goalId}`, goalData);
    if (response.status === 200) {
      yield put(updateGoalSuccess(response.data.goal));
    } else {
      yield put(goalsRequestFailure('Failed to update goal'));
    }
  } catch (error) {
    yield put(goalsRequestFailure(errorMessage(error, 'Failed to update goal')));
  }
}

function* deleteGoalSaga(action) {
  try {
    const goalId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/goals/${goalId}`);
    if (response.status === 200) {
      yield put(deleteGoalSuccess(goalId));
    } else {
      yield put(goalsRequestFailure('Failed to delete goal'));
    }
  } catch (error) {
    yield put(goalsRequestFailure(errorMessage(error, 'Failed to delete goal')));
  }
}

export default function* goalsSaga() {
  yield takeLatest(getAllGoalsRequest.type, getAllGoalsSaga);
  yield takeLatest(createGoalRequest.type, createGoalSaga);
  yield takeLatest(updateGoalRequest.type, updateGoalSaga);
  yield takeLatest(deleteGoalRequest.type, deleteGoalSaga);
}
