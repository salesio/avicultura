import { doc, getDoc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db } from '../firebase';
import type { AppState } from '../types';
import { createSeedState, readLocalState, writeLocalState } from './localStore';

const FARM_OVERRIDE_KEY = 'avigestao_shared_farm_id';

export function getSharedFarmId(defaultUid: string): string {
  return localStorage.getItem(FARM_OVERRIDE_KEY) || defaultUid;
}

export function setSharedFarmId(farmId: string | null): void {
  if (!farmId || !farmId.trim()) {
    localStorage.removeItem(FARM_OVERRIDE_KEY);
  } else {
    localStorage.setItem(FARM_OVERRIDE_KEY, farmId.trim());
  }
}

export async function pushStateToFirestore(farmId: string, state: AppState): Promise<void> {
  const ref = doc(db, 'farms', farmId);
  await setDoc(ref, state);
}

export async function subscribeToFarm(
  farmId: string,
  onData: (state: AppState) => void
): Promise<Unsubscribe> {
  const ref = doc(db, 'farms', farmId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const initial = localStorage.getItem('avigestao_state_v2')
      ? readLocalState()
      : createSeedState();
    await setDoc(ref, initial);
  }

  return onSnapshot(ref, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data() as AppState;
      writeLocalState(data, false);
      onData(data);
    }
  });
}
