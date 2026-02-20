from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import time

# 브라우저 종료 방지 및 봇 탐지 우회 옵션 설정
chrome_options = Options()
chrome_options.add_experimental_option("detach", True)

# 봇 탐지 우회를 위한 설정
chrome_options.add_argument("--disable-blink-features=AutomationControlled")
chrome_options.add_experimental_option("excludeSwitches", ["enable-automation"])
chrome_options.add_experimental_option("useAutomationExtension", False)
chrome_options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36")

# 드라이버 실행 (기존에 설치된 드라이버 사용 시도)
driver = webdriver.Chrome(options=chrome_options)

# webdriver 속성 제거 (탐지 우회 핵심)
driver.execute_cdp_cmd("Page.addScriptToEvaluateOnNewDocument", {
    "source": """
        Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined
        })
    """
})

# 구글 접속
driver.get("https://www.google.com")

# 약간의 대기 (사람처럼 보이기 위함)
time.sleep(2)

try:
    # 검색창 찾기
    search_box = driver.find_element(By.NAME, "q")
    
    # 글자를 하나씩 입력하는 효과 (봇 탐지 완화)
    for char in "berkeley":
        search_box.send_keys(char)
        time.sleep(0.1)
    
    time.sleep(1)
    search_box.send_keys(Keys.RETURN)
    
    print("검색 시도 완료. 만약 여전히 로봇 체크가 뜬다면 수동으로 한 번만 풀어주세요.")
except Exception as e:
    print(f"오류 발생: {e}")
