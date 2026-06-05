import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { parseCsvFile, getDisplayName as getDisplay } from '../lib/csvParser.js';

const CsvMappingContext = createContext(null);

export function CsvMappingProvider({ children }) {
  const [mapping, setMapping] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [fileName, setFileName] = useState('');
  const mappingRef = useRef(null);

  // Clean up on unmount (or page close)
  useEffect(() => {
    const cleanup = () => {
      mappingRef.current = null;
      setMapping(null);
      setIsLoaded(false);
    };

    window.addEventListener('beforeunload', cleanup);
    return () => {
      cleanup();
      window.removeEventListener('beforeunload', cleanup);
    };
  }, []);

  const loadCsv = useCallback(async (file) => {
    try {
      const map = await parseCsvFile(file);
      mappingRef.current = map;
      setMapping(map);
      setIsLoaded(true);
      setFileName(file.name);
      return map.size;
    } catch (err) {
      throw err;
    }
  }, []);

  const clearMapping = useCallback(() => {
    mappingRef.current = null;
    setMapping(null);
    setIsLoaded(false);
    setFileName('');
  }, []);

  const getDisplayName = useCallback((studentId) => {
    return getDisplay(mappingRef.current, studentId);
  }, [mapping]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    mapping,
    isLoaded,
    fileName,
    loadCsv,
    clearMapping,
    getDisplayName,
    studentCount: mapping?.size ?? 0
  };

  return (
    <CsvMappingContext.Provider value={value}>
      {children}
    </CsvMappingContext.Provider>
  );
}

export function useCsvMapping() {
  const ctx = useContext(CsvMappingContext);
  if (!ctx) throw new Error('useCsvMapping must be used within CsvMappingProvider');
  return ctx;
}

export default CsvMappingContext;
