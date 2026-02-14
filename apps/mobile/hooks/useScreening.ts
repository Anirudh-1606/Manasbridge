import { useContext } from 'react';
import { ScreeningContext } from '../contexts/ScreeningContext';

export function useScreening() {
  return useContext(ScreeningContext);
}
