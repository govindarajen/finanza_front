import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getUsersRequest,
  getGroupsRequest,
  getGroupsSuccess,
  getGroupsFailure,
  createUserRequest,
  createUserSuccess,
  createUserFailure,
  toggleBanRequest,
  toggleBanFailure,
  updateUserGroupRequest,
  updateUserGroupFailure,
  updateAdminUserRequest,
  updateAdminUserSuccess,
  updateAdminUserFailure,
  deleteUserRequest,
  deleteUserSuccess,
  deleteUserFailure,
  resetPasswordEmailRequest,
  resetPasswordEmailSuccess,
  resetPasswordEmailFailure,
} from './adminReducer';

function getErrorMessage(error, fallback) {
  return error.response?.data?.error || error.response?.data?.message || error.message || fallback;
}

function* getGroupsSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/groups/all');
    if (response.status === 200) {
      yield put(getGroupsSuccess(response.data.groups || []));
    } else {
      yield put(getGroupsFailure('Failed to fetch groups'));
    }
  } catch (error) {
    yield put(getGroupsFailure(getErrorMessage(error, 'Failed to fetch groups')));
  }
}

function* createUserSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/users/adminCreate', action.payload);
    if (response.status === 201) {
      // Re-fetch the sanitized user list (no personal data).
      yield put(createUserSuccess());
      yield put(getUsersRequest());
    } else {
      yield put(createUserFailure('Failed to create user'));
    }
  } catch (error) {
    yield put(createUserFailure(getErrorMessage(error, 'Failed to create user')));
  }
}

function* toggleBanSaga(action) {
  try {
    const { userId, banned } = action.payload;
    const response = yield call([apiClient, apiClient.put], '/users/ban', { userId, banned });
    if (response.status === 200) {
      yield put(getUsersRequest());
    } else {
      yield put(toggleBanFailure('Failed to update ban'));
    }
  } catch (error) {
    yield put(toggleBanFailure(getErrorMessage(error, 'Failed to update ban')));
  }
}

function* updateUserGroupSaga(action) {
  try {
    const { userId, groupId } = action.payload;
    const response = yield call([apiClient, apiClient.put], '/users/updateUser', { userId, fields: { groupId } });
    if (response.status === 200) {
      yield put(getUsersRequest());
    } else {
      yield put(updateUserGroupFailure('Failed to update group'));
    }
  } catch (error) {
    yield put(updateUserGroupFailure(getErrorMessage(error, 'Failed to update group')));
  }
}

function* updateAdminUserSaga(action) {
  try {
    const { userId, fields } = action.payload;
    const response = yield call([apiClient, apiClient.put], '/users/updateUser', { userId, fields });
    if (response.status === 200) {
      yield put(updateAdminUserSuccess());
      yield put(getUsersRequest());
    } else {
      yield put(updateAdminUserFailure('Failed to update user'));
    }
  } catch (error) {
    yield put(updateAdminUserFailure(getErrorMessage(error, 'Failed to update user')));
  }
}

function* deleteUserSaga(action) {
  try {
    const userId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/users/${userId}`);
    if (response.status === 200) {
      yield put(deleteUserSuccess());
      yield put(getUsersRequest());
    } else {
      yield put(deleteUserFailure('Failed to delete user'));
    }
  } catch (error) {
    yield put(deleteUserFailure(getErrorMessage(error, 'Failed to delete user')));
  }
}

function* resetPasswordEmailSaga(action) {
  try {
    const userId = action.payload;
    const response = yield call([apiClient, apiClient.post], `/users/${userId}/reset-password-email`);
    if (response.status === 200) {
      yield put(resetPasswordEmailSuccess(response.data));
    } else {
      yield put(resetPasswordEmailFailure('Failed to send reset email'));
    }
  } catch (error) {
    yield put(resetPasswordEmailFailure(getErrorMessage(error, 'Failed to send reset email')));
  }
}

export default function* adminSaga() {
  yield takeLatest(getGroupsRequest.type, getGroupsSaga);
  yield takeLatest(createUserRequest.type, createUserSaga);
  yield takeLatest(toggleBanRequest.type, toggleBanSaga);
  yield takeLatest(updateUserGroupRequest.type, updateUserGroupSaga);
  yield takeLatest(updateAdminUserRequest.type, updateAdminUserSaga);
  yield takeLatest(deleteUserRequest.type, deleteUserSaga);
  yield takeLatest(resetPasswordEmailRequest.type, resetPasswordEmailSaga);
}
