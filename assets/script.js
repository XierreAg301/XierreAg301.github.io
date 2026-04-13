// script.js - Auto scroll and active nav functionality

document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    // Function to remove active class from all nav links
    function removeActiveClass() {
        navLinks.forEach(link => link.classList.remove('active'));
    }

    // Function to add active class to the nav link corresponding to the current section
    function addActiveClass(target) {
        const activeLink = document.querySelector(`.nav-link[data-target="${target}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    const navbar = document.querySelector('.sticky');
    const navbarHeight = navbar ? navbar.offsetHeight : 0;

    // Add scroll margin to each section for sticky navbar offset
    sections.forEach(section => {
        section.style.scrollMarginTop = navbarHeight + 'px';
    });

    // Function to get the current section in view
    function getCurrentSection() {
        let current = '';
        const threshold = navbarHeight + 20;
        sections.forEach(section => {
            const rect = section.getBoundingClientRect();
            if (rect.top <= threshold && rect.bottom > threshold) {
                current = section.getAttribute('id');
            }
        });
        return current;
    }

    // Add click event listeners to nav links for smooth scrolling
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('data-target');
            const targetSection = document.getElementById(target);
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                // Set active immediately
                removeActiveClass();
                addActiveClass(target);
            }
        });
    });

    // IntersectionObserver to update active nav when sections enter view
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                removeActiveClass();
                addActiveClass(entry.target.id);
            }
        });
    }, {
        root: null,
        rootMargin: `-${navbarHeight}px 0px -55% 0px`,
        threshold: 0.25
    });

    sections.forEach(section => observer.observe(section));

    // Fallback scroll listener to ensure active state updates reliably
    window.addEventListener('scroll', function() {
        const currentSection = getCurrentSection();
        if (currentSection) {
            removeActiveClass();
            addActiveClass(currentSection);
        }
    });

    // Set initial active state on load
    const initialSection = getCurrentSection() || 'about';
    addActiveClass(initialSection);
});