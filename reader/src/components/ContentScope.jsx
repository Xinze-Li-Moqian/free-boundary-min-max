import { createContext, useContext } from 'react';

export const CurrentObject = createContext(null);
export const CopyContext = createContext(false);
export function useContentId(id) {
  return useContext(CopyContext) ? undefined : id;
}
export function Place({ id }) { return <span id={useContentId(id)} />; }
export function Figure({ id, children }) { return <figure id={useContentId(id)}>{children}</figure>; }
