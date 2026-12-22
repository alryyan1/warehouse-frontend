<?php

/**
 * Hostinger bridge: public_html/.htaccess sends every /api/* request here.
 *
 * The Laravel project lives OUTSIDE public_html, next to it, so .env, vendor/ and storage/
 * can never be downloaded from the web:
 *
 *   domains/wd.alroomy.com/
 *     public_html/          <- frontend build (this file is public_html/laravel/index.php)
 *     warehouse-backend/    <- Laravel project
 *
 * This is Laravel's own public/index.php with the paths pointed at that folder.
 */

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$backend = dirname(__DIR__, 2).'/warehouse-backend';

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = $backend.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require $backend.'/vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once $backend.'/bootstrap/app.php';

$app->handleRequest(Request::capture());
