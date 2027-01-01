import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { useAppSelector } from './app/hooks';
import { router } from './app/routes';
import { store } from './app/store';

/** Los lectores de pantalla eligen la pronunciación según `<html lang>`. */
function DocumentLanguage() {
  const language = useAppSelector((state) => state.ui.language);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return null;
}

export default function App() {
  return (
    <Provider store={store}>
      <DocumentLanguage />
      <RouterProvider router={router} />
    </Provider>
  );
}
