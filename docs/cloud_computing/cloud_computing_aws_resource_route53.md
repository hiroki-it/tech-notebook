---
title: 【IT技術の知見】Amazon Route 53
description: Amazon Route 53
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon Route 53

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

クラウド DNS サーバーとして働く。

リクエストされたドメイン名と EC2 のグローバル IP アドレスをマッピングしている。

名前の由来は、名前解決時に `53` 番ポートを使用するためである。

> - [【AWS】 Amazon Route 53について解説 – AWSインフラ研究所](https://go-journey.club/archives/2665)

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon Route 53のホストゾーンにエイリアスレコードを設定すると、ドメイン名の問い合わせに対してAWS ALBのアドレスを返せる。

```mermaid
flowchart LR
    n1("Amazon Route 53")
    n2("AWS ALB")

    n1 <-->|エイリアスレコードで名前解決先に指定する| n2
```

![route53_name-resolution](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/route53_name-resolution.png)

1. クライアント PC は、`www.example.com` にマッピングされる IP アドレスのキャッシュを検索する。キャッシュが無ければ、クライアント PC はドメイン名をキャッシュ DNS サーバーに問い合わせる。

2. キャッシュ DNS サーバーは、IP アドレスのキャッシュを検索する。キャッシュが無ければ、キャッシュ DNS サーバーはドメイン名を DNS サーバーに問い合わせる。

3. Amazon Route 53 は、IP アドレスのキャッシュを検索する。キャッシュが無ければ、Amazon Route 53 は IP アドレスを検索する。また、キャッシュ DNS サーバーにこれを返却する。

<table>
  <thead>
<tr>
  <th style="text-align:center">ドメイン名</th>
  <th style="text-align:center">Amazon Route 53 による変換</th>
  <th style="text-align:center">IP アドレス</th>
</tr>
  </thead>
  <tbody>
<tr>
  <td style="text-align:center"><code>http://www.example.com</code></td>
  <td style="text-align:center">⇄</td>
  <td style="text-align:center"><code>203.142.205.139</code></td>
</tr>
  </tbody>
</table>

4. キャッシュ DNS サーバーは、IP アドレスを NAT に返却する。このとき、IP アドレスのネットワーク間変換が起こる。

5. NAT は、IP アドレスをクライアント PC に返却する。

6. クライアント PC は、返却された IP アドレスに基づいて Web ページにリクエストを送信する。

<br>

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の Route 53 モジュールを使用し、パブリックホストゾーンと A レコードを作成する。

所有するドメイン名と宛先の固定 IP アドレスを指定し、ドメインの登録先でネームサーバーを Route 53 のものに変更する。

```terraform
module "zone" {
  source  = "terraform-aws-modules/route53/aws"
  version = "6.5.1"

  name = "example.com"
  records = {
    app = {
      type    = "A"
      ttl     = 300
      records = ["203.0.113.10"]
    }
  }
}
```

> - [terraform-aws-modules/route53/aws (6.5.1) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/route53/aws/6.5.1)

<br>

### 外部ドメインの初期設定

ドメインを購入したドメインレジストラが、ドメイン名を名前解決する。

そのため、AWS 以外 (例：お名前ドットコム) でドメインを購入した場合、Amazon Route 53 の NS レコード値を、ドメインを実際に購入したサービスのドメインレジストラに登録する必要がある。

これにより、ドメインレジストラに対して IP アドレスの問い合わせがあった場合、Amazon Route 53 の NS レコード値が DNS サーバーへレスポンスされるようになる。

DNS サーバーが Amazon Route 53 に問い合わせると、Amazon Route 53 は DNS サーバーとして動作し、アプリケーションの IP アドレスをレスポンスする。

一方で逆も同様で、AWS 以外のシステムのドメインを Amazon Route 53 で購入した場合、そのシステムの NS レコードを Amazon Route 53 へ登録することになる。

## 04. ホストゾーンと DNS レコードの設定

<table>
  <thead>
    <tr>
      <th>設定項目</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>ホストゾーン</td>
      <td>DNS ゾーン情報として、ドメイン名を設定する。</td>
    </tr>
    <tr>
      <td>DNS レコードセット</td>
      <td>名前解決時のルーティング方法を設定する。DNS ゾーンとしてのホストゾーン配下に、サブドメイン名を設定することもできる。</td>
    </tr>
  </tbody>
</table>

<br>

## 05. DNS レコードによる名前解決

### DNS レコードとは

各ホストゾーンにドメインの名前解決方法を定義した DNS レコードを設定する。

> - [How internet traffic is routed to your website or web application - Amazon Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/welcome-dns-service.html#welcome-dns-service-how-to-configure)

### DNS レコードタイプの種類

<table>
  <thead>
    <tr>
      <th>DNS レコードタイプ</th>
      <th>説明</th>
      <th>名前解決の仕組み</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A</td>
      <td>リクエストをフォワーディングしたい AWS リソースの、IPv4 アドレスまたは DNS 名を設定する。</td>
      <td>IPv4 アドレスが返却される。</td>
      <td></td>
    </tr>
    <tr>
      <td>AAAA</td>
      <td>リクエストをフォワーディングしたい AWS リソースの、IPv6 アドレスまたは DNS 名を設定する。</td>
      <td>IPv6 アドレスが返却される。</td>
      <td></td>
    </tr>
    <tr>
      <td>CNAME</td>
      <td>リクエストをフォワーディングしたい任意のサーバーのドメイン名を設定する。</td>
      <td>ドメイン名にリダイレクトする。</td>
      <td>設定するドメイン名は AWS リソースでなくともよい。</td>
    </tr>
    <tr>
      <td>NS</td>
      <td>IP アドレスの問い合わせに応えられる DNS サーバーの名前が定義されている。</td>
      <td>DNS サーバーの名前が返却される。</td>
      <td></td>
    </tr>
    <tr>
      <td>MX</td>
      <td>リクエストをフォワーディングしたいメールサーバーのドメイン名を設定する。</td>
      <td>メールサーバーのドメイン名が返却される。</td>
      <td></td>
    </tr>
    <tr>
      <td>TXT</td>
      <td>リクエストをフォワーディングしたいサーバーのドメイン名に紐付けられた文字列を設定する。</td>
      <td>ドメイン名に紐付けられた文字列が返却される。</td>
      <td></td>
    </tr>
  </tbody>
</table>

### AWS リソースの DNS 名、ドメイン名、エンドポイント名

![url_email_structure](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/url_email_structure.png)

<table>
  <thead>
    <tr>
      <th>種別</th>
      <th>AWS リソース</th>
      <th>例</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td rowspan="2">DNS 名</td>
      <td>AWS ALB</td>
      <td><code>&lt;ALB名&gt;-&lt;ランダムな文字列&gt;.ap-northeast-1.elb.amazonaws.com</code></td>
    </tr>
    <tr>
      <td>Amazon EC2</td>
      <td><code>ec2-&lt;パブリックIPをハイフン区切りにしたもの&gt;.ap-northeast-1.compute.amazonaws.com</code></td>
    </tr>
    <tr>
      <td>ドメイン名</td>
      <td>Amazon CloudFront</td>
      <td><code>&lt;発行されたランダム文字列&gt;.cloudfront.net</code></td>
    </tr>
    <tr>
      <td rowspan="3">エンドポイント名</td>
      <td>Amazon Aurora</td>
      <td><code>&lt;DBクラスター名&gt;&lt;ランダムな文字列&gt;.ap-northeast-1.rds.amazonaws.com.</code></td>
    </tr>
    <tr>
      <td>Amazon RDS</td>
      <td><code>&lt;DBインスタンス名&gt;&lt;ランダムな文字列&gt;.ap-northeast-1.rds.amazonaws.com.</code></td>
    </tr>
    <tr>
      <td>Amazon S3</td>
      <td><code>&lt;バケット名&gt;.ap-northeast-1.amazonaws.com</code></td>
    </tr>
  </tbody>
</table>

### DNS キャッシュ

ルートサーバーは世界に 13 機しか存在しておらず、現実的には、世界中から届く名前解決リクエストをすべて処理できない。

そこで、IP アドレスとドメイン名の関係をキャッシュするプロキシサーバー (キャッシュ DNS サーバー) が使用されている。

基本的には、プロキシサーバーと DNS サーバーは区別されるが、Amazon Route 53 はプロキシサーバーと DNS サーバーの能力を両立している。

<br>

## 06. リゾルバーによる名前解決

### リゾルバーとは

Amazon VPC 内のリソースからの DNS クエリに応答し、プライベートホストゾーンのドメイン名やパブリックなドメイン名を名前解決する。

<br>

## 07. DNS ルーティング

### ルーティングポリシーとは

ドメイン名の名前解決ルールを設定する。

> - [Choosing a routing policy - Amazon Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html)
> - [Amazon Route 53のルーティングがすごすぎる件](https://zenn.dev/seyama/articles/02118b0914183e)

### シンプル

ドメイン名に単一の IP アドレスを紐付けられる。

ドメインの名前解決では、単一の IP アドレスが返却される。

### 複数値回答

ドメイン名に複数の IP アドレスを紐付けられる。

ドメインの名前解決では、正常な IP アドレスを均等に返却する。

ヘルスチェック機能を持つラウンドロビン方式と言い換えてもよい。

### 加重

ドメイン名に複数の IP アドレスを紐付けられる。

ドメインの名前解決では、IP アドレスを指定した割合で返却する。

同じ名前で複数のレコードを作成し、各レコードのルーティングポリシーを加重とする。

これらの重み付けの合計を `100` にする。

現環境から新環境にできるだけ素早く切り替えられるように、DNS キャッシュである TTL (秒) はあらかじめ短く設定しておく。

<table>
  <thead>
    <tr>
      <th>レコード名</th>
      <th>ルーティングポリシー</th>
      <th>TTL (秒)</th>
      <th>重み付け</th>
      <th>ルーティング先</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>example.com</code></td>
      <td>加重</td>
      <td><code>60</code></td>
      <td><code>30</code></td>
      <td>ブルー環境の ALB (現環境)</td>
    </tr>
    <tr>
      <td><code>example.com</code></td>
      <td>加重</td>
      <td><code>60</code></td>
      <td><code>70</code></td>
      <td>グリーン環境の ALB (新環境)</td>
    </tr>
  </tbody>
</table>

![aws_route53_routing-policy_weighted-routing](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_route53_routing-policy_weighted-routing.png)

> - [AWS Route53の加重ルーティング機能で本番インフラを無停止・段階的にECS環境に移行する - 弥生開発者ブログ](https://tech-blog.yayoi-kk.co.jp/entry/2021/12/06/000000)

<br>
