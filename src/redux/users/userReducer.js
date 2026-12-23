import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    username: null,
    fullName: null,
    lang: 'en',
    pref: null,
    hasPage: false,
    rights: []
  },
  loading: false,
  error: null,
  loadingPref: false,
  errorPref: null,

};

export const accountSlice = createSlice({
    name: "account",
    initialState,
    reducers: {
        loginRequest: (state, action) => {
            state.loading = true;
            state.error = null;
        },
        loginSuccess: (state, action) => {
            state.value = {
                ...state.value,
                ...action.payload,
                hasPage: action.payload.hasPage,
                rights: action.payload.groupId?.rights || []
            }
            state.loading = false;
            state.error = null;
        },
        loginFailure: (state, action) => {
            state.loading = false;
            state.error = action.payload;
        },
        setLogout: (state) => {
            // No side effects here, saga will handle localStorage
            return initialState;
        },

        clearAuthError: (state) => {
            state.error = null;
        },

        updateUserPreferencesRequest: (state, action) => {
            state.loadingPref = true;
            state.error = null;
        },
        updateUserPreferencesSuccess: (state, action) => {
            state.loadingPref = false;
            state.value.pref = action.payload || state.value.pref;
        },
        updateUserPreferencesFailure: (state, action) => {
            state.loadingPref = false;
            state.errorPref = action.payload;
        },
        updateUserProfileRequest: (state, action) => {
            state.loading = true;
            state.error = null;
        },
        updateUserProfileSuccess: (state, action) => {
            state.loading = false;
            state.value = {
                ...state.value,
                ...action.payload
            }
        },
        updateUserProfileFailure: (state, action) => {
            state.loading = false;
            state.error = action.payload;
        },
            

    },
  });
  
export const { 
            loginRequest,
            loginSuccess,
            loginFailure,
            setLogout,
            updateUserPreferencesRequest, 
            updateUserPreferencesSuccess,
            updateUserPreferencesFailure,
            
            updateUserProfileRequest,
            updateUserProfileSuccess,
            updateUserProfileFailure,
            
            clearAuthError,
            } = accountSlice.actions;

            
export default accountSlice.reducer;
