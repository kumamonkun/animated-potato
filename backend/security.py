from datetime import datetime, timedelta
from jose import JWTError, jwt
from dotenv import load_dotenv
import hashlib, hmac, os, secrets

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'))

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM  = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES  = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
REFRESH_TOKEN_EXPIRE_DAYS    = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

# In-memory refresh token store  {token: user_id}
# Production: store in DB or Redis
_refresh_tokens: dict[str, str] = {}

def hash_password(password: str) -> str:
    salt = os.urandom(32).hex()
    hashed = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 260000).hex()
    return f"{salt}${hashed}"

def verify_password(plain: str, hashed: str) -> bool:
    try:
        salt, h = hashed.split('$')
        check = hashlib.pbkdf2_hmac('sha256', plain.encode(), salt.encode(), 260000).hex()
        return hmac.compare_digest(check, h)
    except Exception:
        return False

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    to_encode["exp"] = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode["type"] = "access"
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    token = secrets.token_urlsafe(48)
    _refresh_tokens[token] = user_id
    return token

def validate_refresh_token(token: str):
    """Returns user_id if valid, None if invalid/expired."""
    return _refresh_tokens.get(token)

def revoke_refresh_token(token: str):
    _refresh_tokens.pop(token, None)

def decode_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None
