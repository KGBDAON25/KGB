// (주)다온25 웹사이트 메인 JavaScript 파일

// 전역 변수
let currentUser = null;
let isLoggedIn = false;

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    loadSessionData();
    loadBoardPosts();
    initializeRevenueChart();
});

// 앱 초기화
function initializeApp() {
    // 모바일 메뉴 토글
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    
    mobileMenuBtn.addEventListener('click', function() {
        mobileMenu.classList.toggle('hidden');
    });

    // 모달 이벤트 리스너 설정
    setupModalEvents();
    
    // 폼 이벤트 리스너 설정
    setupFormEvents();
    
    // 네비게이션 스크롤 효과
    setupScrollNavigation();
}

// 모달 이벤트 설정
function setupModalEvents() {
    // 로그인 모달
    const loginBtn = document.getElementById('loginBtn');
    const mobileLoginBtn = document.getElementById('mobileLoginBtn');
    const loginModal = document.getElementById('loginModal');
    const closeLoginModal = document.getElementById('closeLoginModal');
    
    [loginBtn, mobileLoginBtn].forEach(btn => {
        btn.addEventListener('click', () => showModal(loginModal));
    });
    
    closeLoginModal.addEventListener('click', () => hideModal(loginModal));
    
    // 회원가입 모달
    const signupBtn = document.getElementById('signupBtn');
    const mobileSignupBtn = document.getElementById('mobileSignupBtn');
    const signupModal = document.getElementById('signupModal');
    const closeSignupModal = document.getElementById('closeSignupModal');
    
    [signupBtn, mobileSignupBtn].forEach(btn => {
        btn.addEventListener('click', () => showModal(signupModal));
    });
    
    closeSignupModal.addEventListener('click', () => hideModal(signupModal));
    
    // 게시글 작성 모달
    const writePostBtn = document.getElementById('writePostBtn');
    const writePostModal = document.getElementById('writePostModal');
    const closeWritePostModal = document.getElementById('closeWritePostModal');
    const cancelWritePost = document.getElementById('cancelWritePost');
    
    writePostBtn.addEventListener('click', () => {
        if (!isLoggedIn) {
            alert('게시글을 작성하려면 로그인이 필요합니다.');
            showModal(loginModal);
            return;
        }
        showModal(writePostModal);
    });
    
    [closeWritePostModal, cancelWritePost].forEach(btn => {
        btn.addEventListener('click', () => hideModal(writePostModal));
    });
    
    // 모달 배경 클릭 시 닫기
    [loginModal, signupModal, writePostModal].forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal);
            }
        });
    });
}

// 폼 이벤트 설정
function setupFormEvents() {
    // 로그인 폼
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', handleLogin);
    
    // 회원가입 폼
    const signupForm = document.getElementById('signupForm');
    signupForm.addEventListener('submit', handleSignup);
    
    // 문의하기 폼
    const contactForm = document.getElementById('contactForm');
    contactForm.addEventListener('submit', handleContactForm);
    
    // 게시글 작성 폼
    const writePostForm = document.getElementById('writePostForm');
    writePostForm.addEventListener('submit', handleWritePost);
}

// 스크롤 네비게이션 설정
function setupScrollNavigation() {
    // 부드러운 스크롤
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                
                // 모바일 메뉴 닫기
                const mobileMenu = document.getElementById('mobileMenu');
                mobileMenu.classList.add('hidden');
            }
        });
    });
}

// 모달 표시/숨기기
function showModal(modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function hideModal(modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    
    // 폼 리셋
    const form = modal.querySelector('form');
    if (form) {
        form.reset();
    }
}

// 로그인 처리
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        showLoading('로그인 중...');
        
        // 사용자 조회
        const response = await fetch(`tables/users?search=${encodeURIComponent(email)}`);
        const result = await response.json();
        
        // 사용자 인증 (실제 환경에서는 서버사이드에서 처리해야 함)
        const user = result.data.find(u => 
            u.email === email && 
            u.password === btoa(password) && // 간단한 인코딩 (실제로는 해싱 필요)
            u.is_active
        );
        
        if (user) {
            currentUser = user;
            isLoggedIn = true;
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            sessionStorage.setItem('isLoggedIn', 'true');
            
            updateUIForLoggedInUser();
            hideModal(document.getElementById('loginModal'));
            showAlert('success', '로그인되었습니다.');
        } else {
            showAlert('error', '이메일 또는 비밀번호가 올바르지 않습니다.');
        }
    } catch (error) {
        console.error('로그인 오류:', error);
        showAlert('error', '로그인 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 회원가입 처리
async function handleSignup(e) {
    e.preventDefault();
    
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const phone = document.getElementById('signupPhone').value;
    const password = document.getElementById('signupPassword').value;
    const passwordConfirm = document.getElementById('signupPasswordConfirm').value;
    
    // 유효성 검사
    if (password !== passwordConfirm) {
        showAlert('error', '비밀번호가 일치하지 않습니다.');
        return;
    }
    
    if (password.length < 6) {
        showAlert('error', '비밀번호는 6자 이상이어야 합니다.');
        return;
    }
    
    try {
        showLoading('가입 처리 중...');
        
        // 중복 이메일 확인
        const checkResponse = await fetch(`tables/users?search=${encodeURIComponent(email)}`);
        const checkResult = await checkResponse.json();
        
        if (checkResult.data.length > 0) {
            showAlert('error', '이미 가입된 이메일입니다.');
            return;
        }
        
        // 회원 정보 저장
        const userData = {
            name: name,
            email: email,
            phone: phone,
            password: btoa(password), // 간단한 인코딩 (실제로는 해싱 필요)
            is_active: true,
            registration_date: new Date().toISOString()
        };
        
        const response = await fetch('tables/users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        if (response.ok) {
            hideModal(document.getElementById('signupModal'));
            showAlert('success', '회원가입이 완료되었습니다. 로그인해주세요.');
        } else {
            throw new Error('회원가입 실패');
        }
    } catch (error) {
        console.error('회원가입 오류:', error);
        showAlert('error', '회원가입 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 문의하기 폼 처리
async function handleContactForm(e) {
    e.preventDefault();
    
    const name = document.getElementById('contactName').value;
    const email = document.getElementById('contactEmail').value;
    const subject = document.getElementById('contactSubject').value;
    const message = document.getElementById('contactMessage').value;
    
    try {
        showLoading('메시지 전송 중...');
        
        const contactData = {
            name: name,
            email: email,
            subject: subject,
            message: message,
            status: 'new'
        };
        
        const response = await fetch('tables/contacts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(contactData)
        });
        
        if (response.ok) {
            document.getElementById('contactForm').reset();
            showAlert('success', '메시지가 전송되었습니다. 빠른 시일 내에 답변드리겠습니다.');
            
            // 이메일 전송 (실제 구현 시에는 서버사이드에서 처리)
            sendEmailNotification(contactData);
        } else {
            throw new Error('메시지 전송 실패');
        }
    } catch (error) {
        console.error('문의하기 오류:', error);
        showAlert('error', '메시지 전송 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 게시글 작성 처리
async function handleWritePost(e) {
    e.preventDefault();
    
    if (!isLoggedIn) {
        showAlert('error', '로그인이 필요합니다.');
        return;
    }
    
    const title = document.getElementById('postTitle').value;
    const content = document.getElementById('postContent').value;
    
    try {
        showLoading('게시글 저장 중...');
        
        const postData = {
            title: title,
            content: content,
            author: currentUser.name,
            author_email: currentUser.email,
            views: 0,
            likes: 0,
            status: 'published'
        };
        
        const response = await fetch('tables/posts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(postData)
        });
        
        if (response.ok) {
            hideModal(document.getElementById('writePostModal'));
            showAlert('success', '게시글이 등록되었습니다.');
            loadBoardPosts(); // 게시글 목록 새로고침
        } else {
            throw new Error('게시글 저장 실패');
        }
    } catch (error) {
        console.error('게시글 작성 오류:', error);
        showAlert('error', '게시글 작성 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 게시판 데이터 로드
async function loadBoardPosts() {
    try {
        const response = await fetch('tables/posts?sort=-created_at&limit=5');
        const result = await response.json();
        
        const boardContainer = document.getElementById('boardContainer');
        
        if (result.data && result.data.length > 0) {
            boardContainer.innerHTML = '';
            
            result.data.forEach(post => {
                const postElement = createPostElement(post);
                boardContainer.appendChild(postElement);
            });
        } else {
            boardContainer.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-comments text-4xl mb-4"></i>
                    <p>아직 게시글이 없습니다. 첫 번째 게시글을 작성해보세요!</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('게시글 로드 오류:', error);
        document.getElementById('boardContainer').innerHTML = `
            <div class="text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-4xl mb-4"></i>
                <p>게시글을 불러오는 중 오류가 발생했습니다.</p>
            </div>
        `;
    }
}

// 게시글 요소 생성
function createPostElement(post) {
    const postDiv = document.createElement('div');
    postDiv.className = 'border-b border-gray-200 pb-4 mb-4 hover:bg-gray-50 p-4 rounded-lg transition duration-200';
    
    const createdDate = new Date(post.created_at).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    postDiv.innerHTML = `
        <div class="flex justify-between items-start mb-2">
            <h4 class="text-lg font-semibold text-gray-900 cursor-pointer hover:text-blue-600" onclick="viewPost('${post.id}')">
                ${post.title}
            </h4>
            <span class="text-sm text-gray-500">${createdDate}</span>
        </div>
        <p class="text-gray-600 mb-2 line-clamp-2">${post.content.length > 100 ? post.content.substring(0, 100) + '...' : post.content}</p>
        <div class="flex justify-between items-center text-sm text-gray-500">
            <span>작성자: ${post.author}</span>
            <div class="flex space-x-4">
                <span><i class="fas fa-eye mr-1"></i>${post.views || 0}</span>
                <span><i class="fas fa-heart mr-1"></i>${post.likes || 0}</span>
            </div>
        </div>
    `;
    
    return postDiv;
}

// 게시글 상세 보기
async function viewPost(postId) {
    try {
        // 조회수 증가
        const post = await fetch(`tables/posts/${postId}`);
        const postData = await post.json();
        
        const updatedViews = (postData.views || 0) + 1;
        await fetch(`tables/posts/${postId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ views: updatedViews })
        });
        
        // 게시글 상세 페이지로 이동 (간단한 alert로 대체)
        alert(`게시글: ${postData.title}\n\n작성자: ${postData.author}\n작성일: ${new Date(postData.created_at).toLocaleString('ko-KR')}\n조회수: ${updatedViews}\n\n${postData.content}`);
        
        // 게시글 목록 새로고침
        loadBoardPosts();
    } catch (error) {
        console.error('게시글 조회 오류:', error);
        showAlert('error', '게시글을 불러올 수 없습니다.');
    }
}

// 세션 데이터 로드
function loadSessionData() {
    const savedUser = sessionStorage.getItem('currentUser');
    const savedLoginState = sessionStorage.getItem('isLoggedIn');
    
    if (savedUser && savedLoginState === 'true') {
        currentUser = JSON.parse(savedUser);
        isLoggedIn = true;
        updateUIForLoggedInUser();
    }
}

// 로그인된 사용자를 위한 UI 업데이트
function updateUIForLoggedInUser() {
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const mobileLoginBtn = document.getElementById('mobileLoginBtn');
    const mobileSignupBtn = document.getElementById('mobileSignupBtn');
    
    // 로그인/회원가입 버튼을 사용자 정보와 로그아웃 버튼으로 변경
    [loginBtn, mobileLoginBtn].forEach(btn => {
        btn.textContent = `${currentUser.name}님`;
        btn.className = btn.className.replace('bg-blue-600 hover:bg-blue-700', 'bg-gray-600 hover:bg-gray-700');
        btn.onclick = null;
    });
    
    [signupBtn, mobileSignupBtn].forEach(btn => {
        btn.textContent = '로그아웃';
        btn.className = btn.className.replace('bg-green-600 hover:bg-green-700', 'bg-red-600 hover:bg-red-700');
        btn.onclick = handleLogout;
    });
}

// 로그아웃 처리
function handleLogout() {
    currentUser = null;
    isLoggedIn = false;
    sessionStorage.removeItem('currentUser');
    sessionStorage.removeItem('isLoggedIn');
    
    // UI 원래대로 복구
    location.reload();
}

// 이메일 알림 전송 (실제 구현)
function sendEmailNotification(contactData) {
    // 실제 환경에서는 서버사이드에서 이메일 전송 처리
    // 여기서는 mailto 링크를 사용한 임시 구현
    const subject = encodeURIComponent(`[다온25 홈페이지 문의] ${contactData.subject}`);
    const body = encodeURIComponent(
        `문의자 정보:\n이름: ${contactData.name}\n이메일: ${contactData.email}\n\n문의 내용:\n${contactData.message}`
    );
    
    // 회사 이메일로 자동 전송 (브라우저의 기본 메일 클라이언트 사용)
    const mailtoLink = `mailto:asiakgb1@naver.com?subject=${subject}&body=${body}`;
    
    // 새 창에서 메일 클라이언트 열기 (사용자가 선택할 수 있도록)
    setTimeout(() => {
        if (confirm('메시지가 저장되었습니다. 이메일 클라이언트로 직접 전송하시겠습니까?')) {
            window.open(mailtoLink);
        }
    }, 1000);
}

// 알림 메시지 표시
function showAlert(type, message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
        type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
    }`;
    
    alertDiv.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} mr-2"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-white hover:text-gray-200">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(alertDiv);
    
    // 5초 후 자동 제거
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.remove();
        }
    }, 5000);
}

// 로딩 스피너 표시/숨김
function showLoading(message = '처리 중...') {
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'loadingOverlay';
    loadingDiv.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    
    loadingDiv.innerHTML = `
        <div class="bg-white rounded-lg p-8 flex items-center space-x-4">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span class="text-gray-700">${message}</span>
        </div>
    `;
    
    document.body.appendChild(loadingDiv);
}

function hideLoading() {
    const loadingDiv = document.getElementById('loadingOverlay');
    if (loadingDiv) {
        loadingDiv.remove();
    }
}

// 유틸리티 함수들
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// 매출 차트 초기화
function initializeRevenueChart() {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;
    
    const revenueData = {
        labels: ['2025년', '2026년', '2027년'],
        datasets: [{
            label: '매출 목표',
            data: [0.5, 5, 20],  // 0.5억원 = 5천만원
            backgroundColor: [
                'rgba(59, 130, 246, 0.8)',   // Blue - 시작
                'rgba(99, 102, 241, 0.8)',   // Indigo - 성장
                'rgba(139, 92, 246, 0.8)'    // Purple - 확장
            ],
            borderColor: [
                'rgba(59, 130, 246, 1)',
                'rgba(99, 102, 241, 1)',
                'rgba(139, 92, 246, 1)'
            ],
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false,
        }]
    };
    
    const config = {
        type: 'bar',
        data: revenueData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: false
                },
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 2,
                    cornerRadius: 12,
                    titleFont: {
                        size: 16,
                        weight: 'bold'
                    },
                    bodyFont: {
                        size: 14
                    },
                    callbacks: {
                        title: function(context) {
                            return context[0].label + ' 목표';
                        },
                        label: function(context) {
                            const value = context.parsed.y;
                            if (value < 1) {
                                return `매출: ${(value * 10)}천만원`;
                            }
                            return `매출: ${value}억원`;
                        },
                        afterLabel: function(context) {
                            const growthRates = ['기반구축', '📈 10배 성장', '📊 4배 확장'];
                            return growthRates[context.dataIndex];
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 25,
                    ticks: {
                        callback: function(value) {
                            if (value < 1 && value > 0) {
                                return (value * 10) + '천만원';
                            }
                            return value + '억원';
                        },
                        font: {
                            family: 'Noto Sans KR',
                            size: 12,
                            weight: 'bold'
                        },
                        color: '#374151'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        font: {
                            family: 'Noto Sans KR',
                            weight: 'bold',
                            size: 14
                        },
                        color: '#1f2937'
                    },
                    grid: {
                        display: false
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutCubic'
            }
        }
    };
    
    new Chart(ctx, config);
}

// 사업별 매출 분석 차트 (필요시 사용)
function createBusinessRevenueChart(canvasId, year, data) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    const config = {
        type: 'doughnut',
        data: {
            labels: Object.keys(data),
            datasets: [{
                data: Object.values(data),
                backgroundColor: [
                    '#3B82F6', '#10B981', '#F59E0B', 
                    '#EF4444', '#8B5CF6', '#06B6D4'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `${year}년 사업별 매출 구성`,
                    font: {
                        family: 'Noto Sans KR',
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    position: 'bottom',
                    labels: {
                        font: {
                            family: 'Noto Sans KR'
                        },
                        padding: 20
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${context.parsed}억원 (${percentage}%)`;
                        }
                    }
                }
            }
        }
    };
    
    new Chart(ctx, config);
}

// 전역 함수로 노출 (HTML에서 사용)
window.viewPost = viewPost;
window.createBusinessRevenueChart = createBusinessRevenueChart;