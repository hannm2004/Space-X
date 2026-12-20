import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import AuthShell from './AuthShell'

describe('AuthShell', () => {
  it('đặt biểu mẫu cạnh khung giới thiệu quyền lợi của tài khoản', () => {
    render(
      <MemoryRouter>
        <AuthShell>
          <h1>Đăng nhập</h1>
        </AuthShell>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Đăng nhập' })).not.toBeNull()
    const gioiThieu = within(screen.getByRole('complementary', { name: 'Tài khoản học viên' }))
    expect(gioiThieu.getAllByRole('listitem')).toHaveLength(3)
    expect(gioiThieu.getByText(/không thu tiền thật/)).not.toBeNull()
  })
})
