import { chromium } from 'playwright';

(async () => {
    // 브라우저 실행 (headless: false로 해야 눈에 보입니다)
    const browser = await chromium.launch({
        headless: false,
        // 봇 탐지 우회를 위한 인자 추가
        args: ['--disable-blink-features=AutomationControlled']
    });

    // 브라우저 컨텍스트 생성 (실제 사용자와 유사한 환경 설정)
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        viewport: { width: 1280, height: 720 }
    });

    const page = await context.newPage();

    // 구글 접속
    await page.goto('https://www.google.com');

    // 검색창 찾기 (구글 검색창의 name은 'q')
    const searchBox = await page.locator('textarea[name="q"], input[name="q"]');
    
    // 사람처럼 보이게 한 글자씩 타이핑 (delay 옵션)
    await searchBox.type('berkeley', { delay: 100 });

    // 엔터키 입력
    await page.keyboard.press('Enter');

    console.log('검색이 완료되었습니다. 브라우저를 수동으로 닫기 전까지 유지됩니다.');

    // 브라우저가 자동으로 닫히지 않도록 대기 (프로세스가 종료되지 않게 함)
    // 혹은 특정 이벤트를 무한 대기할 수 있습니다.
    await new Promise(() => {}); 
})();
