import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { installLinkGuard } from './ol/linkGuard';

// 원라인 앱 안에서 열렸으면 바깥 링크 막기(그리기 전에 — ?ol= 표를 AuthContext 가 지우기 전)
installLinkGuard();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
