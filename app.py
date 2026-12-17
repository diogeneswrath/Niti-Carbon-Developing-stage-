from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="NITI Carbon | Regulatory Intelligence",
    page_icon="🌿",
    layout="wide",
    initial_sidebar_state="collapsed",
)

HTML_FILE = Path(__file__).parent / "index.html"

st.markdown(
    """
    <style>
      .block-container { padding: 0 !important; max-width: 100% !important; }
      header, footer { visibility: hidden; }
      [data-testid="stAppViewContainer"] { background: #10110f; }
    </style>
    """,
    unsafe_allow_html=True,
)

if not HTML_FILE.exists():
    st.error("index.html is missing. Keep app.py and index.html in the same folder.")
    st.stop()

html = HTML_FILE.read_text(encoding="utf-8")

# The original website is displayed inside an iframe.
# Its HTML/CSS/JavaScript interface is retained rather than rewritten in Streamlit.
components.html(
    html,
    height=900,
    scrolling=True,
)
