<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
    }

    private function makeUser(string $role = Role::OWNER, array $attributes = []): User
    {
        return User::factory()->create(array_merge([
            'role_id' => Role::where('slug', $role)->value('id'),
            'is_active' => true,
        ], $attributes));
    }

    public function test_user_can_login_with_email(): void
    {
        $user = $this->makeUser(Role::OWNER, ['email' => 'owner@example.test']);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@example.test',
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'role' => ['slug']]]);

        $this->assertSame(Role::OWNER, $response->json('user.role.slug'));
        $this->assertNotNull($user->fresh()->last_login_at);
    }

    public function test_user_can_login_with_username(): void
    {
        $this->makeUser(Role::CASHIER, ['username' => 'kasir01', 'email' => 'kasir@example.test']);

        $this->postJson('/api/v1/auth/login', [
            'login' => 'kasir01',
            'password' => 'password',
        ])->assertOk()->assertJsonPath('user.role.slug', Role::CASHIER);
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        $this->makeUser(Role::OWNER, ['email' => 'owner@example.test']);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@example.test',
            'password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonValidationErrors('login');
    }

    public function test_inactive_user_cannot_login(): void
    {
        $this->makeUser(Role::OWNER, ['email' => 'inactive@example.test', 'is_active' => false]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'inactive@example.test',
            'password' => 'password',
        ])->assertStatus(422)->assertJsonValidationErrors('login');
    }

    public function test_protected_routes_require_authentication(): void
    {
        $this->getJson('/api/v1/products')->assertUnauthorized();
        $this->getJson('/api/v1/dashboard')->assertUnauthorized();
    }

    public function test_me_returns_authenticated_user(): void
    {
        $user = $this->makeUser(Role::ADMIN);

        Sanctum::actingAs($user);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.role.slug', Role::ADMIN);
    }

    public function test_logout_revokes_token(): void
    {
        $this->makeUser(Role::OWNER, ['email' => 'owner@example.test']);

        $token = $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@example.test',
            'password' => 'password',
        ])->json('token');

        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
