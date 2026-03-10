import React, { createContext, useContext, useReducer, useCallback, ReactNode } from 'react';
import { Campaign, CampaignFilters, Job } from './types';

interface AppState {
  selectedCampaignIds: string[];
  filters: CampaignFilters;
  jobs: Job[];
  toasts: { id: string; message: string; type: 'success' | 'error' | 'info' }[];
}

type Action =
  | { type: 'SET_SELECTED'; ids: string[] }
  | { type: 'TOGGLE_SELECTED'; id: string }
  | { type: 'CLEAR_SELECTED' }
  | { type: 'SET_FILTERS'; filters: Partial<CampaignFilters> }
  | { type: 'SET_JOBS'; jobs: Job[] }
  | { type: 'UPDATE_JOB'; job: Job }
  | { type: 'ADD_TOAST'; toast: AppState['toasts'][0] }
  | { type: 'REMOVE_TOAST'; id: string };

const defaultFilters: CampaignFilters = {
  search: '',
  status: [],
  type: [],
  sortBy: 'name',
  sortOrder: 'asc',
  page: 1,
  pageSize: 10,
};

const initialState: AppState = {
  selectedCampaignIds: [],
  filters: defaultFilters,
  jobs: [],
  toasts: [],
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_SELECTED':
      return { ...state, selectedCampaignIds: action.ids };
    case 'TOGGLE_SELECTED': {
      const exists = state.selectedCampaignIds.includes(action.id);
      return {
        ...state,
        selectedCampaignIds: exists
          ? state.selectedCampaignIds.filter(id => id !== action.id)
          : [...state.selectedCampaignIds, action.id],
      };
    }
    case 'CLEAR_SELECTED':
      return { ...state, selectedCampaignIds: [] };
    case 'SET_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.filters } };
    case 'SET_JOBS':
      return { ...state, jobs: action.jobs };
    case 'UPDATE_JOB':
      return {
        ...state,
        jobs: state.jobs.map(j => (j.id === action.job.id ? action.job : j)),
      };
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.toast] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.id) };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppState must be used within AppProvider');
  return context;
}

export function useFilters() {
  const { state, dispatch } = useAppState();
  const setFilters = useCallback(
    (filters: Partial<CampaignFilters>) => dispatch({ type: 'SET_FILTERS', filters }),
    [dispatch]
  );
  const resetFilters = useCallback(
    () => dispatch({ type: 'SET_FILTERS', filters: defaultFilters }),
    [dispatch]
  );
  return { filters: state.filters, setFilters, resetFilters };
}

export function useSelection() {
  const { state, dispatch } = useAppState();
  return {
    selectedIds: state.selectedCampaignIds,
    toggle: (id: string) => dispatch({ type: 'TOGGLE_SELECTED', id }),
    setAll: (ids: string[]) => dispatch({ type: 'SET_SELECTED', ids }),
    clear: () => dispatch({ type: 'CLEAR_SELECTED' }),
  };
}
