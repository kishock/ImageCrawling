# PythonSelenium

Playwright 기반 브라우저 자동화 및 UPS Tracking 연동 스크립트 모음입니다.  
현재 코드는 TypeScript(Node.js)로 구성되어 있으며, 브라우저 시나리오 테스트와 UPS 조회 자동화(웹 UI/API)를 각각 실행할 수 있습니다.

## 프로젝트 소개

이 프로젝트는 다음 목적을 위해 만들어졌습니다.

1. Playwright로 실제 브라우저 동작 자동화
2. UPS Tracking 정보를 웹 UI 또는 API 방식으로 조회
3. 실행 결과(PDF/JSON)를 로컬 폴더에 저장

## 기본 구성

1. `test-playwright.ts`
- Playwright 기본 동작 확인용 샘플 스크립트
- 브라우저를 열고 Google 검색을 자동 수행

2. `ups-tracking-playwright.ts`
- UPS 사이트 UI를 직접 조작해 Tracking 조회
- POD(Proof of Delivery) PDF 링크가 있으면 다운로드 시도

3. `ups-tracking-api.ts`
- UPS OAuth 토큰을 발급받아 Tracking API 호출
- 결과를 JSON 파일로 저장

## 프로젝트 구조

```text
PythonSelenium/
  src/
    scripts/
      test-playwright.ts
      ups-tracking-playwright.ts
      ups-tracking-api.ts
  output/
    pod_pdfs/                # UI 기반 POD PDF 저장 위치
    tracking_api_output/     # API 기반 JSON 저장 위치
  package.json
  tsconfig.json
  .gitignore
  README.md
```

## 요구 사항

1. Node.js 18 이상 권장 (LTS 권장)
2. npm
3. 인터넷 연결 (UPS/Google 접속 및 Playwright 브라우저 설치 시 필요)

## 다운로드 및 실행 방법

### 1) 저장소 다운로드

이미 로컬에 폴더가 있으면 이 단계는 건너뛰세요.

```powershell
git clone https://github.com/kishock/ImageCrawling.git
cd PythonSelenium
```

### 2) 의존성 설치

```powershell
npm install
npx playwright install
```

### 3) 실행

```powershell
npm run pw:test
npm run ups:pw
npm run ups:api
```

## npm 스크립트 설명

1. `npm run pw:test`
- `src/scripts/test-playwright.ts` 실행

2. `npm run ups:pw`
- `src/scripts/ups-tracking-playwright.ts` 실행
- POD가 있으면 `output/pod_pdfs`에 저장

3. `npm run ups:api`
- `src/scripts/ups-tracking-api.ts` 실행
- 결과 JSON을 `output/tracking_api_output`에 저장

4. `npm run typecheck`
- TypeScript 타입 검사만 수행(빌드 없음)

5. `npm run build`
- TypeScript 컴파일 결과를 `dist/`에 생성

## UPS API 실행 전 환경 변수

`ups:api` 실행 전에 아래 값을 설정해야 합니다.

```powershell
$env:UPS_CLIENT_ID="your_client_id"
$env:UPS_CLIENT_SECRET="your_client_secret"
$env:UPS_TRACKING_NUMBERS="1Z123...,1Z456..."
```

선택 변수:

```powershell
$env:UPS_BASE_URL="https://wwwcie.ups.com"
$env:UPS_TRANSACTION_SRC="tracking-script"
```

## 결과 파일 위치

1. UI 방식(POD PDF): `output/pod_pdfs`
2. API 방식(JSON): `output/tracking_api_output`

## 트러블슈팅

1. `ts-node` 관련 오류가 날 때
- `npm install` 재실행 후 다시 시도

2. 브라우저 실행 실패 시
- `npx playwright install` 재실행

3. UPS API 인증 실패 시
- `UPS_CLIENT_ID`, `UPS_CLIENT_SECRET` 값 확인
- 테스트/운영용 BASE URL이 맞는지 확인
