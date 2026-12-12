# thkim-lab-frontend

Neko 1의 React·Vite 채팅 웹입니다.

## 개발

Node.js와 프로젝트의 packageManager에 지정된 pnpm을 사용합니다.

    pnpm install --frozen-lockfile
    pnpm dev

Vite 개발 서버가 /api의 HTTP 요청과 WebSocket을 https://thkim.tail969319.ts.net으로 프록시합니다. 다른 백엔드를 사용하려면 .env.example을 .env.local로 복사해 VITE_API_URL을 변경합니다.

게스트는 웹을 열자마자 채팅할 수 있습니다. 게스트 대화는 탭 메모리에만 남으며 로그인 후 시작한 대화부터 계정에 저장됩니다.

## Vercel 배포

Vercel에 GitHub 저장소를 연결하고 `main`을 프로덕션 브랜치로 사용합니다. `vercel.json`에 채팅 링크와 HTTP API 리라이트가 설정되어 있습니다.

WebSocket은 파이 백엔드로 연결됩니다. 프로덕션 Vercel 주소는 백엔드 `CHAT_ORIGINS`에 추가해야 합니다. 프론트의 HTTP 로그인 세션은 해당 Vercel 주소에 저장되며 WebSocket 연결마다 짧은 수명의 일회용 인증 티켓을 사용합니다.

## UI 코드

프론트 소스는 TypeScript와 TSX를 사용합니다. shadcn/ui 컴포넌트는 src/components/ui에 있고, shadcn CLI 설정은 components.json에 있습니다. pnpm check로 타입을 확인하고 pnpm build로 타입 검사와 배포 빌드를 실행합니다.
