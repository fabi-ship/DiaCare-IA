from setuptools import setup, find_packages

with open("README.md", "r", encoding="utf-8") as fh:
    long_description = fh.read()

with open("requirements.txt", "r", encoding="utf-8") as fh:
    requirements = fh.read().splitlines()

setup(
    name="diabcare-backend",
    version="1.0.0",
    author="DiabCare Team",
    author_email="contact@diabcare.cm",
    description="Backend API pour l'application de gestion du diabète DiabCare",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/yourusername/diabcare-backend",
    packages=find_packages(),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Healthcare Industry",
        "Topic :: Scientific/Engineering :: Medical Science Apps.",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.11",
        "Operating System :: OS Independent",
    ],
    python_requires=">=3.11",
    install_requires=requirements,
    extras_require={
        "dev": [
            "pytest==7.4.3",
            "pytest-cov==4.1.0",
            "black==23.9.1",
            "flake8==6.1.0",
            "pre-commit==3.5.0",
        ],
        "ml": [
            "scikit-learn==1.3.0",
            "pandas==2.0.3",
            "numpy==1.24.3",
            "joblib==1.3.1",
            "plotly==5.15.0",
        ],
    },
    entry_points={
        "console_scripts": [
            "diabcare=app.main:main",
        ],
    },
    package_data={
        "app": ["static/*", "static/reports/*", "ml/models/*"],
    },
    include_package_data=True,
    zip_safe=False,
)