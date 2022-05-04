import Immutable, { fromJS } from "immutable";
import { combineReducers } from "redux";

export const TOGGLE_DICT = "@home/TOGGLE_DICT";
export const RESET_DICT_SELECTION = "@home/RESET_DICT_SELECTION";
export const SET_SORT_MODE = "@home/SET_SORT_MODE";
export const SET_VIEW_MODE = "@home/SET_VIEW_MODE";
export const SET_VIEW_SELECTION = "@home/SET_VIEW_SELECTION";

export const toggleDictionary = id => ({
  type: TOGGLE_DICT,
  payload: id
});

export const resetDictionarySelection = () => ({ type: RESET_DICT_SELECTION });

export const setSortMode = mode => ({ type: SET_SORT_MODE, payload: mode });

export const setViewMode = mode => ({ type: SET_VIEW_MODE, payload: mode });
export const setViewSelection = value => ({ type: SET_VIEW_SELECTION, payload: value });

function selectedDicts(state = new Set(), { type, payload }) {
  const id = fromJS(payload);
  switch (type) {
    case TOGGLE_DICT:
      return state.has(id) ? state.delete(id) : state.add(id);
    case RESET_DICT_SELECTION:
      return new Set();
    default:
      return state;
  }
}

function sortMode(state = null, { type, payload }) {
  switch (type) {
    case SET_SORT_MODE:
      return payload;
    default:
      return state;
  }
}

function viewMode(state = null, { type, payload }) {
  switch (type) {
    case SET_VIEW_MODE:
      return payload;
    default:
      return state;
  }
}

function selectedViewValue(state = null, { type, payload }) {
  switch (type) {
    case SET_VIEW_MODE:
      return null;
    case SET_VIEW_SELECTION:
      return payload;
    default:
      return state;
  }
}

export default combineReducers({
  selectedDicts,
  sortMode,
  viewMode,
  selectedViewValue
});
