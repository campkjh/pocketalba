import React from 'react';
import { Link } from 'react-router-dom';

export default function RegisterChoice() {
  return (
    <div className="max-w-md mx-auto mt-16">
      <h1 className="text-2xl font-bold text-center mb-8">회원가입</h1>
      <div className="grid grid-cols-2 gap-4">
        <Link to="/register/user" className="card text-center hover:shadow-md transition hover:border-primary-200 border-2 border-transparent">
          <div className="text-4xl mb-3">👤</div>
          <h2 className="font-bold text-lg mb-1">일반 회원</h2>
          <p className="text-sm text-gray-500">구직자로 가입</p>
        </Link>
        <Link to="/register/business" className="card text-center hover:shadow-md transition hover:border-primary-200 border-2 border-transparent">
          <div className="text-4xl mb-3">🏢</div>
          <h2 className="font-bold text-lg mb-1">사업자 회원</h2>
          <p className="text-sm text-gray-500">구인 공고 게시</p>
        </Link>
      </div>
      <p className="text-center text-sm text-gray-500 mt-6">
        이미 계정이 있으신가요? <Link to="/login" className="text-primary-500 hover:underline">로그인</Link>
      </p>
    </div>
  );
}
