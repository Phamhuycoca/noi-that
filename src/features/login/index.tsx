import type { State } from "../../model";
import { useState } from "react";
import { Alert, Button, Checkbox, Form, Input, Modal } from "antd";
import {
  ArrowRightOutlined,
  LockOutlined,
  UserOutlined,
} from "@ant-design/icons";

const brand = (
  <div className="brand">
    <i />
    Orbit
  </div>
);
const lines = Array.from({ length: 70 }, (_, i) => {
  const t = i / 69;
  return (
    <path
      key={i}
      d={`M-20 ${180 + t * 260} C180 ${-50 + 620 * t} 310 ${520 - 500 * t} 630 ${60 + 220 * t}`}
    />
  );
});
export function Login({ enter }: { enter: (orders: State) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(values: unknown) {
    setBusy(true);
    setError("");
    try {
      const response = await post("login", values);
      if (response.ok) enter(await response.json());
      else
        setError(
          response.status === 429
            ? "Vui lòng thử lại sau một phút."
            : response.status === 401
              ? "Tên đăng nhập hoặc mật khẩu chưa đúng."
              : "Không thể đăng nhập. Hãy thử lại.",
        );
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main>
      <aside>
        {brand}
        <section>
          <small>ORBIT ADMIN</small>
          <h1>
            Xưởng gỗ
            <br />
            nội thất<span>.</span>
          </h1>
          <p>
            Quản lý đơn hàng, vật tư và sản xuất
            <br />
            tại một nơi.
          </p>
        </section>
        <svg
          viewBox="0 0 600 450"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wave">
              <stop stopColor="#539aff" />
              <stop offset=".52" stopColor="#725aff" />
              <stop offset="1" stopColor="#58efef" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#wave)" strokeWidth=".95">
            {lines}
          </g>
        </svg>
      </aside>
      <article>
        <div className="form">
          {brand}
          <h2>Đăng nhập</h2>
          <p>Chào mừng bạn trở lại với Orbit.</p>
          <Form
            layout="vertical"
            requiredMark={false}
            onFinish={login}
            size="large"
          >
            <Form.Item
              label="Tên đăng nhập"
              name="username"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Nhập tên đăng nhập",
                },
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="Nhập tên đăng nhập"
                autoComplete="username"
              />
            </Form.Item>
            <Form.Item
              label="Mật khẩu"
              name="password"
              rules={[{ required: true, message: "Nhập mật khẩu" }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
              />
            </Form.Item>
            <div className="row">
              <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>Ghi nhớ đăng nhập</Checkbox>
              </Form.Item>
              <button
                type="button"
                onClick={() =>
                  Modal.info({
                    title: "Khôi phục mật khẩu",
                    content:
                      "Liên hệ người vận hành máy chủ Orbit để đặt lại mật khẩu nội thất.",
                  })
                }
              >
                Quên mật khẩu?
              </button>
            </div>
            {error && <Alert type="error" title={error} showIcon />}
            <Button block type="primary" htmlType="submit" loading={busy}>
              Đăng nhập <ArrowRightOutlined />
            </Button>
          </Form>
        </div>
        <footer>© 2026 Orbit</footer>
      </article>
    </main>
  );
}
const post = (path: string, data: unknown = {}) =>
  fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
